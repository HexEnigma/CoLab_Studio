import dagre from 'dagre';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

/**
 * Calculates the X and Y positions for nodes based on their edges.
 * @param {Array} nodes - React Flow nodes
 * @param {Array} edges - React Flow edges
 * @param {String} direction - 'LR' (Left-to-Right) or 'TB' (Top-to-Bottom)
 */
export const getLayoutedElements = (nodes, edges, direction = 'LR') => {
  // ranksep: horizontal distance between tables
  // nodesep: vertical distance between tables
  dagreGraph.setGraph({ rankdir: direction, ranksep: 400, nodesep: 180 });

  // 1. Feed the nodes to Dagre
  nodes.forEach((node) => {
    // IMPORTANT: Dagre needs to know the physical size of your nodes to space them.
    // Since tables grow based on column count, we estimate the height.
    // (Base header height + ~35px per column). Adjust to match your CSS.
    const estimatedHeight = 50 + ((node.data?.columns?.length || 1) * 35);
    const estimatedWidth = 280; 

    dagreGraph.setNode(node.id, { width: estimatedWidth, height: estimatedHeight });
  });

  // 2. Feed the edges (relationships) to Dagre
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  // 3. Run the layout algorithm
  dagre.layout(dagreGraph);

  // 4. Map the calculated positions back to the React Flow nodes
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    
    return {
      ...node,
      // We shift by width/2 and height/2 because Dagre calculates from the center, 
      // but React Flow places nodes from the top-left corner.
      position: {
        x: nodeWithPosition.x - nodeWithPosition.width / 2,
        y: nodeWithPosition.y - nodeWithPosition.height / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};