import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { GraphData } from '../types';

interface GraphProps {
  data: GraphData;
  onNodeClick: (nodeId: string | null) => void;
  selectedNodeId?: string | null;
  isEditorMode?: boolean;
  onAddLink?: (source: string, target: string) => void;
}

export default function Graph({ data, onNodeClick, selectedNodeId, isEditorMode, onAddLink }: GraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<d3.SimulationNodeDatum, undefined> | null>(null);
  const persistentNodesRef = useRef(new Map<string, any>());

  // Refs for current functions / state to use in D3 event closures
  const isEditorModeRef = useRef(isEditorMode);
  isEditorModeRef.current = isEditorMode;
  const onAddLinkRef = useRef(onAddLink);
  onAddLinkRef.current = onAddLink;
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    // Filter hidden nodes based on collapsed state
    const hiddenNodes = new Set<string>();
    const adj = new Map<string, string[]>();
    for (const link of data.links) {
       const src = typeof link.source === 'object' ? link.source.id : link.source;
       const tgt = typeof link.target === 'object' ? link.target.id : link.target;
       if (!adj.has(src)) adj.set(src, []);
       adj.get(src)!.push(tgt);
    }

    for (const node of data.nodes) {
       if (node.collapsed) {
           const queue = [...(adj.get(node.id) || [])];
           while (queue.length > 0) {
               const curr = queue.shift()!;
               if (!hiddenNodes.has(curr)) {
                   hiddenNodes.add(curr);
                   queue.push(...(adj.get(curr) || []));
               }
           }
       }
    }

    const persistentNodes = persistentNodesRef.current;
    
    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // Create new nodes array while preserving D3 state (x, y, vx, vy)
    const nodes = data.nodes.filter(n => !hiddenNodes.has(n.id)).map(n => {
       const existing = persistentNodes.get(n.id);
       if (existing && existing.x !== undefined && existing.y !== undefined && !isNaN(existing.x) && !isNaN(existing.y)) {
          return { ...n, x: existing.x, y: existing.y, vx: existing.vx, vy: existing.vy, fx: existing.fx, fy: existing.fy };
       }
       return { 
           ...n, 
           x: (width / 2) + (Math.random() - 0.5) * 100, 
           y: (height / 2) + (Math.random() - 0.5) * 100 
       };
    });
    
    const visibleIds = new Set(nodes.map(n => n.id));
    const links = data.links.filter(l => {
       const src = typeof l.source === 'object' ? l.source.id : l.source;
       const tgt = typeof l.target === 'object' ? l.target.id : l.target;
       return visibleIds.has(src) && visibleIds.has(tgt);
    }).map(d => ({
       source: typeof d.source === 'object' ? (d.source as any).id : d.source,
       target: typeof d.target === 'object' ? (d.target as any).id : d.target
    }));

    // Update persistent map
    persistentNodes.clear();
    nodes.forEach((n: any) => persistentNodes.set(n.id, n));

    const svg = d3.select(svgRef.current)
      .attr("width", "100%")
      .attr("height", "100%");

    let g = svg.select<SVGGElement>("g.main-group");
    
    // Initial Setup
    if (g.empty()) {
      g = svg.append("g").attr("class", "main-group");

      const defs = svg.append("defs");
      const shadow = defs.append("filter").attr("id", "shadow").attr("x", "-20%").attr("y", "-20%").attr("width", "140%").attr("height", "140%");
      shadow.append("feDropShadow").attr("dx", "0").attr("dy", "3").attr("stdDeviation", "4").attr("flood-color", "#000000").attr("flood-opacity", "0.15");

      const zoom = d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.05, 8])
        .on("zoom", (e) => g.attr("transform", e.transform));
      
      svg.call(zoom);
      
      // Reset zoom to identity to avoid "nothingness"
      svg.call(zoom.transform, d3.zoomIdentity);

      // Add layers
      g.append("g").attr("class", "links-layer");
      g.append("g").attr("class", "nodes-layer");
      g.append("line").attr("class", "drag-line")
         .attr("stroke", "#8d6e63")
         .attr("stroke-width", 2)
         .attr("stroke-dasharray", "4,4")
         .style("visibility", "hidden")
         .style("pointer-events", "none");
    }

    if (nodes.length === 0 && links.length === 0) {
        g?.select(".links-layer").selectAll("*").remove();
        g?.select(".nodes-layer").selectAll("*").remove();
        if (simulationRef.current) {
            simulationRef.current.stop();
            simulationRef.current.nodes([]);
            (simulationRef.current.force("link") as d3.ForceLink<any, any>).links([]);
            simulationRef.current.alpha(1).restart();
        }
        return;
    }

    let simulation = simulationRef.current;
    if (!simulation) {
       simulation = d3.forceSimulation();
       simulationRef.current = simulation;
    }
    
    // Obsidian-like spread and fluidity
    simulation
      .velocityDecay(0.3)
      .force("link", d3.forceLink().id((d: any) => d.id).distance(150))
      .force("charge", d3.forceManyBody().strength(-200))
      // Strictly use forceCenter and ensure it's balanced
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius((d: any) => d.size * 2 + 5).iterations(3)); // Give a bit more collision buffer

    // Update Force simulation with new data
    simulation.nodes(nodes as any);
    (simulation.force("link") as d3.ForceLink<any, any>).links(links);
    simulation.alpha(1).restart();

    // Drag behavior closing over fresh state refs
    const dragLine = g.select(".drag-line");
    // Remove the previous inverse logic since transform mapping handles this when zoom behavior is correct
    // But calculate coordinates smoothly
    const dragBehavior = d3.drag<any, any>()
        .on("start", (event, d) => {
            if (isEditorModeRef.current && event.sourceEvent.shiftKey) {
               dragLine.style("visibility", "visible")
                       .attr("x1", d.x).attr("y1", d.y)
                       .attr("x2", d.x).attr("y2", d.y);
            } else {
               if (!event.active) simulation!.alphaTarget(0.3).restart();
               d.fx = d.x;
               d.fy = d.y;
            }
        })
        .on("drag", (event, d) => {
             let tx = event.x;
             let ty = event.y;
             if (event.sourceEvent && svgRef.current) {
                 const ptr = d3.pointer(event.sourceEvent, g.node() as Element);
                 tx = ptr[0];
                 ty = ptr[1];
             }
             if (isEditorModeRef.current && dragLine.style("visibility") === "visible") {
                dragLine.attr("x2", tx).attr("y2", ty);
             } else {
                d.fx = tx;
                d.fy = ty;
             }
        })
        .on("end", (event, d) => {
             if (dragLine.style("visibility") === "visible") {
                dragLine.style("visibility", "hidden");
                let targetNode = null;
                let tx = event.x;
                let ty = event.y;
                if (event.sourceEvent && svgRef.current) {
                    const ptr = d3.pointer(event.sourceEvent, g.node() as Element);
                    tx = ptr[0];
                    ty = ptr[1];
                }
                for (const n of nodes) {
                   if (n.id === d.id) continue;
                   const dx = (n as any).x - tx;
                   const dy = (n as any).y - ty;
                   if (Math.sqrt(dx*dx + dy*dy) < (n as any).size + 15) { 
                       targetNode = n; 
                       break; 
                   }
               }
               if (targetNode && onAddLinkRef.current) {
                   onAddLinkRef.current(d.id, targetNode.id);
               }
            } else {
               if (!event.active) simulation!.alphaTarget(0);
               d.fx = null;
               d.fy = null;
            }
        });

    // Render Links
    const linkSelection = g.select(".links-layer")
        .selectAll("line.link")
        .data(links, (d: any) => `${d.source.id || d.source}-${d.target.id || d.target}`)
        .join(
            enter => enter.append("line")
                .attr("class", "link")
                .attr("stroke", "#d7ccc8")
                .attr("stroke-width", 1.5)
                .style("opacity", 0)
                .style("pointer-events", "none")
                .call(e => e.transition().duration(500).style("opacity", 1)),
            update => update,
             exit => exit.call(e => e.transition().duration(400).style("opacity", 0).remove())
        );

    // Render Nodes
    const nodeSelection = g.select(".nodes-layer")
        .selectAll("g.node")
        .data(nodes, (d: any) => d.id);

    const nodeEnter = nodeSelection.enter()
        .append("g")
        .attr("class", "node")
        .style("opacity", 0);

    nodeEnter.append("circle")
        .attr("r", (d: any) => d.size)
        .attr("fill", (d: any) => d.color || "#d7ccc8")
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .style("filter", "url(#shadow)");

    nodeEnter.append("text")
        .text((d: any) => d.label)
        .attr("x", 0)
        .attr("y", (d: any) => d.size + 16)
        .attr("text-anchor", "middle")
        .attr("fill", "#4a3f35")
        .style("font-size", "12px")
        .style("font-weight", "600")
        .style("pointer-events", "none")
        .style("user-select", "none");

    const nodeMerge = nodeEnter.merge(nodeSelection as any);

    // Update enter/update styling and logic
    nodeMerge
        .call(dragBehavior)
        .on("click", (event, d: any) => {
            if (event.defaultPrevented) return;
            if (!event.shiftKey && onNodeClickRef.current) {
               onNodeClickRef.current(d.id);
               event.stopPropagation();
            }
        });

    nodeMerge.select("circle")
        .transition().duration(300)
        .attr("r", (d: any) => d.size)
        .attr("fill", (d: any) => d.color || "#d7ccc8")
        .attr("stroke", (d: any) => d.id === selectedNodeId ? "#4a3f35" : "white")
        .attr("stroke-dasharray", (d: any) => d.collapsed ? "4 2" : "none") // visual feedback for collapsed
        .attr("stroke-width", (d: any) => d.id === selectedNodeId ? 3.5 : 2);

    nodeMerge.select("circle").style("cursor", isEditorMode ? "grab" : "pointer");

    nodeMerge.select("text")
        .transition().duration(300)
        .text((d: any) => d.label)
        .attr("y", (d: any) => d.size + 16);

    nodeEnter.transition().duration(500).style("opacity", 1);
    
    nodeSelection.exit()
        .transition().duration(400)
        .style("opacity", 0)
        .remove();

    simulation.on("tick", () => {
        linkSelection
            .attr("x1", (d: any) => d.source.x)
            .attr("y1", (d: any) => d.source.y)
            .attr("x2", (d: any) => d.target.x)
            .attr("y2", (d: any) => d.target.y);

        nodeMerge.attr("transform", (d: any) => {
            return `translate(${d.x},${d.y})`;
        });
    });

  }, [data, selectedNodeId, isEditorMode]);

  useEffect(() => {
     return () => {
       if (simulationRef.current) {
          simulationRef.current.stop();
       }
     };
  }, []);

  // Effect for dynamic focus / blur on selection
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    
    const containerNode = containerRef.current;

    // Add backdrop class functionality to container
    if (selectedNodeId && containerNode && !isEditorMode) {
        d3.select(containerNode).transition().duration(300).style("background-color", "#f0eade"); 
    } else if (containerNode) {
        d3.select(containerNode).transition().duration(300).style("background-color", "transparent"); 
    }

    if (!selectedNodeId || isEditorMode) {
       // Reset styles
       svg.selectAll("g.node").transition().duration(300).style("opacity", 1);
       svg.selectAll("g.node circle").transition().duration(300).style("filter", "url(#shadow)").style("opacity", 1);
       svg.selectAll("g.node text").transition().duration(300).style("filter", "none").style("opacity", 1);
       svg.selectAll(".link").transition().duration(300).style("opacity", 1);
       return;
    }

    // Neighbors calculation
    const neighbors = new Set<string>();
    neighbors.add(selectedNodeId);
    
    data.links.forEach((l: any) => {
       const src = typeof l.source === 'object' ? l.source.id : l.source;
       const tgt = typeof l.target === 'object' ? l.target.id : l.target;
       if (src === selectedNodeId) neighbors.add(tgt);
       if (tgt === selectedNodeId) neighbors.add(src);
    });

    svg.selectAll("g.node")
       .transition().duration(300)
       .style("opacity", (d: any) => d.id === selectedNodeId ? 1 : (neighbors.has(d.id) ? 0.8 : 0.2));

    svg.selectAll("g.node circle")
       .transition().duration(300)
       .style("filter", (d: any) => (d.id === selectedNodeId || neighbors.has(d.id)) ? "url(#shadow)" : "blur(2.5px)");

    svg.selectAll("g.node text")
       .transition().duration(300)
       .style("filter", (d: any) => (d.id === selectedNodeId || neighbors.has(d.id)) ? "none" : "blur(1.5px)");

    svg.selectAll(".link")
       .transition().duration(300)
       .style("opacity", (d: any) => {
           const src = d.source.id || d.source;
           const tgt = d.target.id || d.target;
           return (src === selectedNodeId || tgt === selectedNodeId) ? 0.8 : 0.05;
       });

  }, [selectedNodeId, data.links, isEditorMode]);

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden relative">
      <svg ref={svgRef} className="w-full h-full" />
      {isEditorMode && (
         <div className="absolute top-4 left-4 pointer-events-none text-[11px] text-[#8d6e63] bg-white/50 backdrop-blur px-3 py-1.5 rounded disabled font-medium border border-black/5 shadow-sm">
            İpucu: Bağlantı oluşturmak için <b>Shift</b> tuşuna basılı tutarak sürükleyin.
         </div>
      )}
    </div>
  );
}
