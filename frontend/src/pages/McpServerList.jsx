import { useNavigate } from 'react-router-dom'
import { Plus, Plug, Pencil, Trash2, Terminal, Globe, Radio } from 'lucide-react'
import Header from '../components/Layout/Header'
import { useMcpServers, useMcpServerDispatch, mcpServersApi } from '../context/McpServerContext'
import { useToast } from '../context/ToastContext'

const TYPE_CONFIG = {
    stdio: { label: 'STDIO', icon: Terminal, color: 'var(--accent)' },
    sse: { label: 'SSE', icon: Radio, color: 'var(--warning)' },
    http: { label: 'HTTP', icon: Globe, color: '#3b82f6' }
}

export default function McpServerList() {
    const { servers, loading } = useMcpServers()
    const dispatch = useMcpServerDispatch()
    const navigate = useNavigate()
    const toast = useToast()

    const handleToggle = async (server) => {
        try {
            const result = await mcpServersApi.toggle(server.id)
            dispatch({ type: 'UPDATE_MCP_SERVER', payload: result.server })
        } catch (err) {
            toast.error('切换失败: ' + err.message)
        }
    }

    const handleDelete = async (server) => {
        if (!confirm(`确认删除 MCP 服务器 "${server.name}"？`)) return
        try {
            await mcpServersApi.delete(server.id)
            dispatch({ type: 'DELETE_MCP_SERVER', payload: server.id })
            toast.success('已删除')
        } catch (err) {
            toast.error('删除失败: ' + err.message)
        }
    }

    if (loading) {
        return (
            <>
                <Header title="MCP 服务器" />
                <div className="page-content">
                    <div className="flex flex-col gap-md">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />
                        ))}
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header
                title="MCP 服务器"
                actions={
                    <button className="btn btn-primary" onClick={() => navigate('/mcp-servers/new')}>
                        <Plus size={18} />
                        添加服务器
                    </button>
                }
            />
            <div className="page-content">
                {servers.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <Plug size={48} />
                        </div>
                        <div className="empty-state-title">暂无 MCP 服务器</div>
                        <div className="empty-state-description">
                            添加 MCP 服务器为智能体提供外部工具能力，如 Kubernetes 管理、数据库操作等
                        </div>
                        <button className="btn btn-primary" onClick={() => navigate('/mcp-servers/new')}>
                            <Plus size={18} />
                            添加服务器
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-md">
                        {servers.map(server => {
                            const typeInfo = TYPE_CONFIG[server.type] || TYPE_CONFIG.stdio
                            const TypeIcon = typeInfo.icon
                            const isEnabled = server.enabled !== false

                            return (
                                <div
                                    key={server.id}
                                    className={`mcp-server-card ${isEnabled ? 'enabled' : 'disabled'}`}
                                >
                                    <div className="mcp-server-icon" style={{ background: `${typeInfo.color}15`, color: typeInfo.color }}>
                                        <TypeIcon size={20} />
                                    </div>
                                    <div className="mcp-server-info">
                                        <div className="flex items-center gap-sm">
                                            <span className="mcp-server-name">{server.name}</span>
                                            <span className="badge badge-secondary">
                                                {typeInfo.label}
                                            </span>
                                        </div>
                                        {server.description && (
                                            <div className="text-sm text-muted" style={{ marginTop: 2 }}>{server.description}</div>
                                        )}
                                        <div className="mcp-server-meta">
                                            {server.type === 'stdio'
                                                ? `$ ${server.command} ${(server.args || []).join(' ')}`
                                                : server.url
                                            }
                                        </div>
                                    </div>
                                    <div className="mcp-server-actions">
                                        <label className="toggle-switch" title={isEnabled ? '点击禁用' : '点击启用'}>
                                            <input
                                                type="checkbox"
                                                checked={isEnabled}
                                                onChange={() => handleToggle(server)}
                                                aria-label={`${isEnabled ? '禁用' : '启用'} ${server.name}`}
                                            />
                                            <span className="toggle-slider" />
                                        </label>
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => navigate(`/mcp-servers/${server.id}`)}
                                            title="编辑"
                                            aria-label={`编辑 ${server.name}`}
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => handleDelete(server)}
                                            title="删除"
                                            aria-label={`删除 ${server.name}`}
                                            style={{ color: 'var(--danger)' }}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </>
    )
}
