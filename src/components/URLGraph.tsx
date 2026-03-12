import { useRef, useMemo, useEffect } from 'react'
import ForceGraph2D from 'react-force-graph-2d'
import { DomainIntel } from '../types'

interface URLGraphProps {
    intel: DomainIntel
    width?: number
    height?: number
}

interface GraphNode {
    id: string
    label: string
    type: 'domain' | 'ip' | 'registrar' | 'ns' | 'mx' | 'ssl' | 'location'
    color: string
    val: number
}

interface GraphLink {
    source: string
    target: string
    label: string
}

const TYPE_COLORS = {
    domain: '#3B82F6', // Blue
    ip: '#8B5CF6',     // Purple
    registrar: '#6B7280', // Gray
    ns: '#10B981',     // Green
    mx: '#F59E0B',     // Amber
    ssl: '#EC4899',    // Pink
    location: '#EF4444', // Red
}

export default function URLGraph({ intel, width, height }: URLGraphProps) {
    const fgRef = useRef<any>()

    const graphData = useMemo(() => {
        const nodes: GraphNode[] = []
        const links: GraphLink[] = []

        // 1. Root Domain Node
        const rootId = intel.domain
        nodes.push({
            id: rootId,
            label: rootId,
            type: 'domain',
            color: TYPE_COLORS.domain,
            val: 20
        })

        // 2. IP Nodes
        if (intel.dns.a_records?.length) {
            intel.dns.a_records.forEach(ip => {
                nodes.push({
                    id: ip,
                    label: ip,
                    type: 'ip',
                    color: TYPE_COLORS.ip,
                    val: 15
                })
                links.push({ source: rootId, target: ip, label: 'resolves to' })

                // Geolocation for the first IP
                if (intel.ip_geo.available && intel.ip_geo.ip === ip) {
                    const locLabel = `${intel.ip_geo.city}, ${intel.ip_geo.country}`
                    nodes.push({
                        id: 'location',
                        label: locLabel,
                        type: 'location',
                        color: TYPE_COLORS.location,
                        val: 10
                    })
                    links.push({ source: ip, target: 'location', label: 'located in' })
                }
            })
        }

        // 3. Name Servers
        if (intel.dns.ns_records?.length) {
            intel.dns.ns_records.forEach(ns => {
                nodes.push({
                    id: ns,
                    label: ns,
                    type: 'ns',
                    color: TYPE_COLORS.ns,
                    val: 10
                })
                links.push({ source: rootId, target: ns, label: 'served by' })
            })
        }

        // 4. MX Records
        if (intel.dns.mx_records?.length) {
            intel.dns.mx_records.forEach(mx => {
                nodes.push({
                    id: mx,
                    label: mx,
                    type: 'mx',
                    color: TYPE_COLORS.mx,
                    val: 10
                })
                links.push({ source: rootId, target: mx, label: 'mail handled by' })
            })
        }

        // 5. Registrar
        if (intel.whois.available && intel.whois.registrar) {
            const regId = `reg:${intel.whois.registrar}`
            nodes.push({
                id: regId,
                label: intel.whois.registrar,
                type: 'registrar',
                color: TYPE_COLORS.registrar,
                val: 12
            })
            links.push({ source: rootId, target: regId, label: 'registered at' })
        }

        // 6. SSL Issuer
        if (intel.ssl.available && intel.ssl.issuer_org) {
            const sslId = `ssl:${intel.ssl.issuer_org}`
            nodes.push({
                id: sslId,
                label: intel.ssl.issuer_org,
                type: 'ssl',
                color: TYPE_COLORS.ssl,
                val: 12
            })
            links.push({ source: rootId, target: sslId, label: 'certified by' })
        }

        return { nodes, links }
    }, [intel])

    useEffect(() => {
        if (fgRef.current) {
            fgRef.current.d3Force('charge').strength(-150)
        }
    }, [])

    return (
        <div className="relative w-full h-full bg-neutral-900/50 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
            <ForceGraph2D
                ref={fgRef}
                graphData={graphData}
                width={width}
                height={height}
                nodeLabel="label"
                nodeColor={(node: any) => node.color}
                nodeRelSize={6}
                linkDirectionalArrowLength={3.5}
                linkDirectionalArrowRelPos={1}
                linkCurvature={0.2}
                linkColor={() => 'rgba(255, 255, 255, 0.2)'}
                linkLabel="label"
                onNodeDragEnd={node => {
                    node.fx = node.x;
                    node.fy = node.y;
                }}
                nodeCanvasObject={(node: any, ctx, globalScale) => {
                    const label = node.label;
                    const fontSize = 12 / globalScale;
                    ctx.font = `${fontSize}px Inter, sans-serif`;
                    const textWidth = ctx.measureText(label).width;
                    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2) as [number, number];

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
                    ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2 + 10, bckgDimensions[0], bckgDimensions[1]);

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = node.color;
                    ctx.fillText(label, node.x, node.y + 10 + bckgDimensions[1] / 2);

                    ctx.beginPath();
                    ctx.arc(node.x, node.y, node.val / 2, 0, 2 * Math.PI, false);
                    ctx.fillStyle = node.color;
                    ctx.fill();
                }}
                nodePointerAreaPaint={(node: any, color, ctx) => {
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, node.val / 2, 0, 2 * Math.PI, false);
                    ctx.fill();
                }}
            />
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 pointer-events-none">
                {Object.entries(TYPE_COLORS).map(([type, color]) => (
                    <div key={type} className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded text-[10px] text-white backdrop-blur-sm border border-white/10 uppercase tracking-wider">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        {type}
                    </div>
                ))}
            </div>
        </div>
    )
}
