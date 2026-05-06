import { useState, useRef, useEffect } from 'react';
import { Download, Upload, Settings2, Code, Share2 } from 'lucide-react';
import Graph from './components/Graph';
import DetailPanel from './components/DetailPanel';
import EditorPanel from './components/EditorPanel';
import { defaultGraphData } from './data/defaultData';
import { GraphData, NodeData } from './types';
import JSZip from 'jszip';

import { saveAs } from 'file-saver';

export default function App() {
  const [data, setData] = useState<GraphData>(defaultGraphData);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [showAdminControls, setShowAdminControls] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Shift + Ü
      if (e.shiftKey && e.key.toLowerCase() === 'ü') {
        setShowAdminControls(prev => {
          if (prev) {
             // If hiding, also turn off editor mode
             setIsEditorMode(false);
             setSelectedNodeId(null);
          }
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const selectedNode = isEditorMode ? null : data.nodes.find(n => n.id === selectedNodeId);

  const handleExport = async () => {
    const zip = new JSZip();
    const mediaFolder = zip.folder("audio");
    
    // Create a copy of nodes to avoiding mutating state, and remove large base64 strings
    const nodesExport = data.nodes.map(n => {
       const nodeCopy = { ...n };
       if (n.audioData) {
         // Determine extension from base64 (e.g. data:audio/mp3;base64,...)
         let ext = 'mp3';
         if (n.audioData.startsWith('data:audio/')) {
            ext = n.audioData.split(';')[0].split('/')[1];
         }
         const fileName = n.audioFileName || `audio_${n.id}.${ext}`;
         const base64Content = n.audioData.split(',')[1];
         
         mediaFolder?.file(fileName, base64Content, { base64: true });
         
         nodeCopy.audioPath = `audio/${fileName}`; // Set relative path for import later
         delete nodeCopy.audioData; // Exclude from JSON to save space
       }
       return nodeCopy;
    });

    const exportData = { nodes: nodesExport, links: data.links, projectTitle: data.projectTitle };
    zip.file("data.json", JSON.stringify(exportData, null, 2));

    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, "kultur_agi.zip");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const zip = await JSZip.loadAsync(file);
      const jsonFile = zip.file("data.json") || zip.file("kultur_agi.json"); // fallback
      
      if (!jsonFile) {
        alert("Geçersiz veya uyumsuz ZIP dosyası. 'data.json' bulunamadı.");
        return;
      }

      const jsonString = await jsonFile.async("string");
      const parsed = JSON.parse(jsonString) as GraphData;

      if (parsed.nodes && parsed.links) {
         // Restore media URLs
         for (const n of parsed.nodes) {
             if (n.audioPath && (n.audioPath.startsWith("audio/") || n.audioPath.startsWith("media/"))) {
                 const mediaFile = zip.file(n.audioPath);
                 if (mediaFile) {
                    const blob = await mediaFile.async("blob");
                    n.audioPath = URL.createObjectURL(blob);
                    
                    // Recreate base64 for later re-exports
                    const base64 = await new Promise<string>((resolve) => {
                        const reader = new FileReader();
                        reader.onloadend = () => resolve(reader.result as string);
                        reader.readAsDataURL(blob);
                    });
                    n.audioData = base64;
                 }
             }
         }
         setData(parsed);
         setSelectedNodeId(null);
      } else {
        alert("Geçersiz JSON formatı.");
      }
    } catch (err) {
      console.error(err);
      alert("ZIP dosyası okunamadı veya bozuk.");
    }
    
    e.target.value = ""; // reset input
  };

  const handleNodeClick = (nodeId: string | null) => {
    if (nodeId && !isEditorMode) {
      setData(prev => ({
         ...prev,
         nodes: prev.nodes.map(n => n.id === nodeId ? { ...n, collapsed: !n.collapsed } : n)
      }));
    }
    setSelectedNodeId(nodeId);
  };

  const handleUpdateNode = (nodeId: string, updates: Partial<NodeData>) => {
    setData(prev => ({
      ...prev,
      nodes: prev.nodes.map(n => n.id === nodeId ? { ...n, ...updates } : n)
    }));
  };

  const handleAddNode = () => {
    const newNode: NodeData = {
      id: "node-" + Date.now(),
      label: "Yeni Konu",
      size: 25,
      color: "#d7ccc8"
    };
    setData(prev => ({
      ...prev,
      nodes: [...prev.nodes, newNode]
    }));
    setSelectedNodeId(newNode.id);
  };

  const handleDeleteNode = (nodeId: string) => {
    setData(prev => {
      // Düğümü ve ona bağlı alt dalları (descendants) bul ve sil
      const toDelete = new Set<string>();
      toDelete.add(nodeId);
      
      let size = 0;
      while (toDelete.size > size) {
          size = toDelete.size;
          prev.links.forEach(l => {
              const src = typeof l.source === 'object' ? l.source.id : l.source;
              const tgt = typeof l.target === 'object' ? l.target.id : l.target;
              if (toDelete.has(src)) {
                  toDelete.add(tgt);
              }
          });
      }

      return {
        nodes: prev.nodes.filter(n => !toDelete.has(n.id)),
        links: prev.links.filter(l => {
          const src = typeof l.source === 'object' ? l.source.id : l.source;
          const tgt = typeof l.target === 'object' ? l.target.id : l.target;
          return !toDelete.has(src) && !toDelete.has(tgt);
        })
      };
    });
    setSelectedNodeId(null);
  };

  const handleAddLink = (source: string, target: string) => {
    // Prevent duplicate or self links
    if (source === target) return;
    const exists = data.links.find(l => {
       const src = typeof l.source === 'object' ? l.source.id : l.source;
       const tgt = typeof l.target === 'object' ? l.target.id : l.target;
       return (src === source && tgt === target) || (src === target && tgt === source);
    });
    if (exists) return;

    setData(prev => ({
      ...prev,
      links: [...prev.links, { source, target }]
    }));
  };

  const handleRemoveLink = (sourceId: string, targetId: string) => {
     setData(prev => ({
       ...prev,
       links: prev.links.filter(l => {
         const src = typeof l.source === 'object' ? l.source.id : l.source;
         const tgt = typeof l.target === 'object' ? l.target.id : l.target;
         return !( (src === sourceId && tgt === targetId) || (src === targetId && tgt === sourceId) );
       })
     }));
  };

  return (
    <div 
      className="w-screen h-screen relative flex flex-col font-sans text-[#4a3f35] overflow-hidden bg-[#faf7f2]"
    >
      <div className={`flex-1 h-full w-full grid ${isEditorMode || selectedNode ? 'grid-cols-[1fr_340px]' : 'grid-cols-1'} grid-rows-[64px_1fr_64px]`}>
        
        {/* Header Bar */}
        <header className="col-span-full row-start-1 flex items-center justify-between px-6 bg-white/60 backdrop-blur-[10px] border-b border-black/5 z-30">
          {isEditorMode ? (
            <input 
               value={data.projectTitle || "Yeni Proje"}
               onChange={(e) => setData(prev => ({ ...prev, projectTitle: e.target.value }))}
               title="Başlığı değiştirmek için tıklayın"
               className="bg-transparent font-bold tracking-tight text-[#8d6e63] text-[20px] outline-none border-b-2 border-transparent hover:border-[#8d6e63]/30 focus:border-[#8d6e63]/50 flex-1 max-w-[400px] transition-colors py-1"
               style={{ lineHeight: 1.2 }}
            />
          ) : (
            <div className="text-[20px] font-bold tracking-tight text-[#8d6e63] py-1 border-b-2 border-transparent">
              {data.projectTitle || "KÜLTÜR AĞI"}
            </div>
          )}

          <div className="flex gap-3 h-full items-center">
            {showAdminControls && isEditorMode && (
              <button 
                onClick={() => {
                  if(window.confirm("Tüm ağ yapısı ve eklenen veriler tamamen silinecek. Emin misiniz?")) {
                     setData({ nodes: [], links: [] });
                     setSelectedNodeId(null);
                  }
                }}
                className="px-4 py-2 rounded-lg text-[13px] font-semibold transition-all bg-[#ef5350] border-transparent text-white hover:bg-[#d32f2f] cursor-pointer"
              >
                Her Şeyi Sıfırla
              </button>
            )}
            {showAdminControls && (
              <button 
                onClick={() => {
                  setIsEditorMode(!isEditorMode);
                  if (!isEditorMode) {
                    setSelectedNodeId(null);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-all flex items-center gap-2 border cursor-pointer focus:outline-none
                  ${isEditorMode 
                    ? "bg-[#ef5350] border-transparent text-white" 
                    : "bg-[#8d6e63] border-transparent text-white hover:bg-[#795548]"}`}
              >
                {isEditorMode ? <Code size={16} /> : <Settings2 size={16} />}
                {isEditorMode ? "Editör Modu: Aktif" : "Editör Modu: Kapalı"}
              </button>
            )}
          </div>
        </header>

        {/* Main Graph Area */}
        <main className="relative col-start-1 row-start-2 overflow-hidden z-0">
          <Graph 
            data={data} 
            onNodeClick={handleNodeClick} 
            selectedNodeId={selectedNodeId} 
            isEditorMode={isEditorMode}
            onAddLink={handleAddLink}
          />
        </main>

        {/* Sidebar Frame - Row 2, Col 2 */}
        {(selectedNode || isEditorMode) && (
          <div className="col-start-2 row-start-2 overflow-hidden z-20 shadow-2xl relative">
            {selectedNode && !isEditorMode && (
              <DetailPanel 
                node={selectedNode} 
                onClose={() => setSelectedNodeId(null)} 
              />
            )}
            
            {isEditorMode && (
              <EditorPanel 
                nodeId={selectedNodeId}
                graphData={data}
                onAddNode={handleAddNode}
                onUpdateNode={handleUpdateNode}
                onDeleteNode={handleDeleteNode}
                onAddLink={handleAddLink}
                onRemoveLink={handleRemoveLink}
              />
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="col-span-full row-start-3 bg-white/60 backdrop-blur-[10px] border-t border-black/5 flex items-center justify-between px-6 z-30">
          <div className="text-[12px] text-[#8d6e63] font-medium">
            Toplam: {data.nodes.length} Konu | {data.links.length} Bağlantı
          </div>
          <div className="flex gap-3">
            {showAdminControls && (
              <>
                <button title="ZIP İndir (Export)" onClick={handleExport} className="px-4 py-2 flex items-center gap-2 rounded-lg bg-white border border-black/5 hover:bg-[#efebe9] transition-colors text-[13px] font-semibold text-[#4a3f35] cursor-pointer focus:outline-none">
                  <Download size={16} /> AğZIP Dışa Aktar
                </button>
                <button title="ZIP Yükle (Import)" onClick={() => fileInputRef.current?.click()} className="px-4 py-2 flex items-center gap-2 rounded-lg bg-white border border-black/5 hover:bg-[#efebe9] transition-colors text-[13px] font-semibold text-[#4a3f35] cursor-pointer focus:outline-none">
                  <Upload size={16} /> AğZIP Yükle
                </button>
                <input 
                  type="file" 
                  accept=".zip" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleImport} 
                />
              </>
            )}
          </div>
        </footer>

      </div>
    </div>
  );
}
