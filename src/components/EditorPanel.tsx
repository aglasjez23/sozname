import { useState } from "react";
import { NodeData, GraphData } from "../types";

interface EditorPanelProps {
  nodeId: string | null;
  graphData: GraphData;
  onUpdateNode: (nodeId: string, updates: Partial<NodeData>) => void;
  onAddNode: () => void;
  onDeleteNode: (nodeId: string) => void;
  onAddLink: (source: string, target: string) => void;
  onRemoveLink: (source: string, target: string) => void;
}

const PASTEL_COLORS = [
  "#d7ccc8", "#f5e6e6", "#f2e4d8", "#e6c2b1", "#e8dcd5", "#dcedc8", "#b3e5fc"
];

export default function EditorPanel({ 
  nodeId, 
  graphData, 
  onUpdateNode, 
  onAddNode, 
  onDeleteNode,
  onAddLink,
  onRemoveLink
}: EditorPanelProps) {
  const node = nodeId ? graphData.nodes.find(n => n.id === nodeId) : null;
  const [targetLinkNodeId, setTargetLinkNodeId] = useState<string>("");

  if (!node) {
    return (
      <aside className="w-[340px] bg-white/80 backdrop-blur-[20px] border-l border-black/5 p-6 flex flex-col gap-4 z-20 h-full overflow-y-auto custom-scrollbar text-[#4a3f35]">
        <div className="text-[10px] uppercase tracking-[1px] text-[#8d6e63] font-bold mb-1">Editör Modu</div>
        <p className="text-[13px] text-[#6d4c41] mb-2">Düzenlemek için bir düğüme tıklayın, sürükleyerek oluşturun veya yeni ekleyin.</p>
        <button 
          onClick={onAddNode}
          className="w-full bg-[#efebe9] hover:bg-[#d7ccc8] text-[#4a3f35] border border-black/5 rounded-lg py-2 px-4 text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          + Yeni Düğüm Ekle
        </button>
      </aside>
    );
  }

  const existingConnections = graphData.links.filter(l => 
    (typeof l.source === 'object' ? l.source.id : l.source) === node.id || 
    (typeof l.target === 'object' ? l.target.id : l.target) === node.id
  ).map(l => {
    const oppId = (typeof l.source === 'object' ? l.source.id : l.source) === node.id 
      ? (typeof l.target === 'object' ? l.target.id : l.target)
      : (typeof l.source === 'object' ? l.source.id : l.source);
    return graphData.nodes.find(n => n.id === oppId);
  }).filter(Boolean) as NodeData[];

  const availableNodesToConnect = graphData.nodes.filter(n => n.id !== node.id && !existingConnections.find(ec => ec.id === n.id));

  return (
    <aside className="w-[340px] bg-white/80 backdrop-blur-[20px] border-l border-black/5 p-6 flex flex-col gap-5 z-20 h-full overflow-y-auto custom-scrollbar text-[#4a3f35]">
      <div className="flex flex-col gap-1 -mx-6 -mt-6 p-6 pb-4 border-b border-black/5 bg-[#efebe9]/50">
        <div className="text-[10px] uppercase tracking-[1px] text-[#8d6e63] font-bold">Düzenle</div>
        <h3 className="text-lg font-semibold">{node.label}</h3>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Başlık</label>
        <input 
          type="text" 
          value={node.label || ""}
          onChange={(e) => onUpdateNode(node.id, { label: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Kategori (Deyim/Atasözü/Sanat)</label>
        <input 
          type="text" 
          value={node.category || ""}
          onChange={(e) => onUpdateNode(node.id, { category: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Sanatçı / Yazar</label>
        <input 
          type="text" 
          value={node.artist || ""}
          onChange={(e) => onUpdateNode(node.id, { artist: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Büyüklük (Rakam)</label>
        <div className="flex items-center gap-2">
          <input 
            type="range" 
            min="10" max="100"
            value={node.size || 20}
            onChange={(e) => onUpdateNode(node.id, { size: parseInt(e.target.value) })}
            className="flex-1 accent-[#8d6e63]"
          />
          <input 
            type="number" 
            min="10" max="100"
            value={node.size || 20}
            onChange={(e) => onUpdateNode(node.id, { size: parseInt(e.target.value) || 20 })}
            className="w-16 bg-white border border-black/10 rounded-lg px-2 py-1 text-[13px] focus:border-[#8d6e63] outline-none transition-colors text-center font-medium"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Renk Seçimi</label>
        <div className="flex gap-2 flex-wrap">
          {PASTEL_COLORS.map(color => (
            <button
              key={color}
              onClick={() => onUpdateNode(node.id, { color })}
              className={`w-6 h-6 rounded-full border border-black/10 transition-transform hover:scale-110 cursor-pointer ${node.color === color ? 'ring-2 ring-[#4a3f35] ring-offset-2 ring-offset-white' : ''}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Şarkı Sözü / Kesit</label>
        <textarea 
          value={node.lyrics || ""}
          onChange={(e) => onUpdateNode(node.id, { lyrics: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors h-16 resize-none italic"
          placeholder="İlgili şarkı sözleri..."
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Edebi Analiz Notu</label>
        <textarea 
          value={node.analysis || ""}
          onChange={(e) => onUpdateNode(node.id, { analysis: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors h-24 resize-none"
          placeholder="Analiz notları..."
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Orijinal Link (URL)</label>
        <input 
          type="url" 
          value={node.externalLink || ""}
          onChange={(e) => onUpdateNode(node.id, { externalLink: e.target.value })}
          className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px] focus:border-[#8d6e63] outline-none transition-colors"
          placeholder="https://..."
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] text-[#8d6e63] font-medium">Ses Dosyası Yükle (Mp3)</label>
        <div className="flex flex-col gap-2">
           <input 
            type="file" 
            accept="audio/*"
            title="Sadece ses dosyaları"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                 const reader = new FileReader();
                 reader.onload = (event) => {
                    const dataUrl = event.target?.result as string;
                    onUpdateNode(node.id, { audioData: dataUrl, audioPath: URL.createObjectURL(file), audioFileName: file.name });
                 };
                 reader.readAsDataURL(file);
              }
            }}
            className="text-[12px]"
          />
          {node.audioPath && <span className="text-[11px] text-green-600 block">Kayıt yüklü (veya URL var).</span>}
        </div>
      </div>

      {/* Connections Area */}
      <div className="pt-4 border-t border-black/10 flex flex-col gap-3">
         <h4 className="text-xs text-[#8d6e63] font-medium uppercase tracking-wider">Bağlantılar</h4>
         
         {existingConnections.length > 0 ? (
           <div className="flex flex-col gap-2">
             {existingConnections.map(conn => (
                <div key={conn.id} className="flex justify-between items-center bg-white px-3 py-2 rounded-lg text-[13px] border border-black/5 shadow-sm">
                  <span className="truncate">{conn.label}</span>
                  <button onClick={() => onRemoveLink(node.id, conn.id)} className="text-red-500 hover:text-red-600 px-2 cursor-pointer transition-colors font-medium">Kaldır</button>
                </div>
             ))}
           </div>
         ) : (
           <span className="text-xs text-[#a1887f]">Henüz bağlantı yok. (Graph'tan sürükleyerek bağlayabilirsiniz)</span>
         )}

         {availableNodesToConnect.length > 0 && (
           <div className="flex gap-2 mt-2">
             <select 
               className="flex-1 bg-white border border-black/10 rounded-lg px-2 text-[13px] outline-none text-[#4a3f35] focus:border-[#8d6e63]"
               value={targetLinkNodeId}
               onChange={e => setTargetLinkNodeId(e.target.value)}
             >
               <option value="" disabled>Düğüm Seç...</option>
               {availableNodesToConnect.map(n => (
                 <option key={n.id} value={n.id}>{n.label}</option>
               ))}
             </select>
             <button 
               onClick={() => {
                 if (targetLinkNodeId) {
                   onAddLink(node.id, targetLinkNodeId);
                   setTargetLinkNodeId("");
                 }
               }}
               className="bg-[#d7ccc8] hover:bg-[#bcaaa4] text-[#4a3f35] border border-transparent rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer"
             >
               Bağla
             </button>
           </div>
         )}
      </div>

      <div className="pt-4 mt-auto">
        <button 
          onClick={(e) => {
             e.preventDefault();
             onDeleteNode(node.id);
          }}
          className="w-full bg-[#ef5350] text-white hover:bg-[#d32f2f] shadow border-transparent rounded-lg py-2.5 text-[13px] font-bold transition-colors cursor-pointer uppercase tracking-wide"
        >
          Düğümü Sil (Alt Dallar Dahil)
        </button>
      </div>

    </aside>
  );
}
