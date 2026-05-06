export type NodeData = {
  id: string;
  label: string;
  size: number;
  collapsed?: boolean;
  artist?: string;
  category?: string;
  lyrics?: string;
  analysis?: string;
  audioPath?: string;
  audioData?: string;
  externalLink?: string;
  color?: string;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
};

export type LinkData = {
  source: string | NodeData;
  target: string | NodeData;
};

export type GraphData = {
  nodes: NodeData[];
  links: LinkData[];
};
