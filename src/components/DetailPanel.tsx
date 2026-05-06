import { Play, ExternalLink, Music, PenTool } from "lucide-react";
import { NodeData } from "../types";

interface DetailPanelProps {
  node: NodeData;
  onClose: () => void;
}

export default function DetailPanel({ node, onClose }: DetailPanelProps) {
  return (
    <aside className="w-[340px] bg-white/80 backdrop-blur-[20px] border-l border-black/5 p-6 flex flex-col gap-5 z-20 h-full animate-in slide-in-from-right-4 duration-200 shadow-2xl text-[#4a3f35] overflow-y-auto custom-scrollbar">
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <div className="text-[10px] uppercase tracking-[1px] text-[#8d6e63] font-bold">Kültür Ağı</div>
          <h2 className="text-2xl font-semibold m-0">{node.label}</h2>
          {node.artist && <div className="text-sm font-medium text-[#795548]">{node.artist}</div>}
        </div>
        <button onClick={onClose} className="text-[#a1887f] hover:text-[#4a3f35] transition-colors cursor-pointer">
          ×
        </button>
      </div>

      {node.lyrics && (
        <div className="italic text-[#5d4037] leading-[1.6] border-l-2 border-[#a1887f] pl-4 my-2 text-sm bg-[#efebe9]/50 p-3 rounded-r-lg">
          "{node.lyrics}"
        </div>
      )}

      {node.analysis && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8d6e63] uppercase tracking-wider">
            <PenTool size={14} /> Edebi Analiz
          </div>
          <p className="text-sm text-[#4a3f35] leading-relaxed">
            {node.analysis}
          </p>
        </div>
      )}

      {node.audioPath && (
        <div className="mt-auto bg-[#efebe9] rounded-xl p-4 border border-black/5 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold mb-1 justify-between text-[#5d4037]">
            <span className="flex items-center gap-2"><Music size={14} /> Ses Kaydı</span>
          </div>
          <audio controls className="w-full h-10 outline-none" src={node.audioPath}>
            Your browser does not support the audio element.
          </audio>
        </div>
      )}

      {node.externalLink && (
        <a 
          href={node.externalLink} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-[#8d6e63] hover:bg-[#6d4c41] text-white rounded-lg py-2.5 px-4 font-semibold text-[13px] transition-colors"
        >
          <Play size={16} fill="currentColor" />
          Orijinal Kaynak
          <ExternalLink size={14} className="ml-1 opacity-70" />
        </a>
      )}

      {!node.lyrics && !node.audioPath && !node.externalLink && !node.analysis && !node.artist && (
        <div className="text-center text-[#a1887f] text-sm py-4">
          Bu düğüm için henüz bir içerik eklenmemiş.
        </div>
      )}
    </aside>
  );
}
