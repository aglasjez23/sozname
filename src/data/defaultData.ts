import { GraphData } from "../types";

export const defaultGraphData: GraphData = {
  nodes: [
    { id: "1", label: "Söz Sanatları", size: 45, color: "#d7ccc8", category: "Ana Tema" },
    { id: "2", label: "Deyimler", size: 40, color: "#e6c2b1", category: "Ana Tema" },
    { id: "3", label: "Atasözleri", size: 40, color: "#e8dcd5", category: "Ana Tema" },
    // Edebi Sanatlar
    { id: "4", label: "Teşbih", size: 30, color: "#f5e6e6", category: "Sanat", analysis: "Aralarında ortak ilgi bulunan iki varlıktan, nitelikçe zayıf olanı güçlü olana benzetme sanatıdır." },
    { id: "5", label: "Mecaz-ı Mürsel", size: 30, color: "#f5e6e6", category: "Sanat", analysis: "Bir sözcüğün benzetme amacı güdülmeden gerçek anlamının dışında başka bir sözcük yerine kullanılmasıdır." },
    { id: "6", label: "Kinaye", size: 30, color: "#f5e6e6", category: "Sanat", analysis: "Bir sözcüğün hem gerçek hem de mecaz anlamını düşündürecek biçimde kullanılmasıdır." },
    { id: "7", label: "Mübalağa", size: 30, color: "#f5e6e6", category: "Sanat", analysis: "Bir özelliğin ya da durumun olduğundan çok daha büyük veya küçük gösterilmesi sanatıdır." },
    // Müzik Analizleri (Teşbih üzerinden)
    { id: "8", label: "Islak Islak", size: 25, artist: "Cem Karaca", category: "Şarkı", color: "#f2e4d8", lyrics: "Gecenin nemi mi düşmüş gözlerine?", analysis: "Gözlerdeki yaşlar gecenin nemine, sabah görülen çiy taneciklerine benzetilmiştir.", externalLink: "https://open.spotify.com/track/1a2b3c4d" },
    { id: "9", label: "Adaletin Bu Mu Dünya", size: 25, artist: "Selda Bağcan", category: "Şarkı", color: "#f2e4d8", lyrics: "Kimisi de ölüm yok gibi çalışır", analysis: "Ölüm yaklaşmamışçasına kimse çalışamaz, bu abartmalı bir anlatımdır.", externalLink: "https://open.spotify.com/track/5e6f7g8h" },
    { id: "10", label: "Kan ve Gül", size: 25, artist: "İskender Doğan", category: "Şarkı", color: "#f2e4d8", lyrics: "Kan ve gül, gül ve diken, aşkım ve sen", analysis: "Kendi aşk duygusunu ve sevgilisini kan ve güle, gül ve dikene benzetmiştir.", externalLink: "https://open.spotify.com/track/9i10j11k" },
    { id: "11", label: "Burçak Tarlası", size: 25, artist: "Ruhi Su", category: "Şarkı", color: "#f2e4d8", lyrics: "Bir sevmen bin defa ölmek demekmiş", analysis: "Karşılıksız sevginin acısı bin defa ölmeye benzetilmiştir.", externalLink: "https://open.spotify.com/track/12l13m14n" }
  ],
  links: [
    { source: "1", target: "4" },
    { source: "1", target: "5" },
    { source: "1", target: "6" },
    { source: "1", target: "7" },
    { source: "4", target: "8" },
    { source: "7", target: "9" },
    { source: "4", target: "10" },
    { source: "4", target: "11" },
    { source: "1", target: "2" },
    { source: "1", target: "3" }
  ]
};
