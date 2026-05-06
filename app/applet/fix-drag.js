import fs from 'fs';
const path = './src/components/Graph.tsx';
let data = fs.readFileSync(path, 'utf8');

data = data.replace(
  /\.on\("drag", \(event, d\) => \{[\s\S]*?d\.fy = event\.y;\s*\}\s*\}\)/m,
  `.on("drag", (event, d) => {
             let tx = event.x;
             let ty = event.y;
             if (event.sourceEvent && svgRef.current) {
                 const ptr = d3.pointer(event.sourceEvent, svgRef.current);
                 const transform = d3.zoomTransform(svgRef.current);
                 const [invX, invY] = transform.invert(ptr);
                 tx = invX;
                 ty = invY;
             }
             if (isEditorModeRef.current && dragLine.style("visibility") === "visible") {
                dragLine.attr("x2", tx).attr("y2", ty);
             } else {
                d.fx = tx;
                d.fy = ty;
             }
        })`
);

data = data.replace(
  /\.on\("end", \(event, d\) => \{[\s\S]*?let targetNode = null;\s*for \(const n of nodes\) \{/m,
  `.on("end", (event, d) => {
             if (dragLine.style("visibility") === "visible") {
                dragLine.style("visibility", "hidden");
                let targetNode = null;
                let tx = event.x;
                let ty = event.y;
                if (event.sourceEvent && svgRef.current) {
                    const ptr = d3.pointer(event.sourceEvent, svgRef.current);
                    const transform = d3.zoomTransform(svgRef.current);
                    const [invX, invY] = transform.invert(ptr);
                    tx = invX;
                    ty = invY;
                }
                for (const n of nodes) {`
);

data = data.replace(
  /const dx = \(n as any\)\.x - event\.x;/g,
  `const dx = (n as any).x - tx;`
);

data = data.replace(
  /const dy = \(n as any\)\.y - event\.y;/g,
  `const dy = (n as any).y - ty;`
);

fs.writeFileSync(path, data);
console.log("Done");
