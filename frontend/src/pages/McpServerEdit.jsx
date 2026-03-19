import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, Terminal, Globe, Radio, Loader2 } from 'lucide-react'
import Header from '../components/Layout/Header'
import { useMcpServerDispatch, mcpServersApi } from '../context/McpServerContext'
import { useToast } from '../context/ToastContext'

const TYPE_OPTIONS = [
    { value: 'stdio', label: 'STDIO', desc: '命令行进程', icon: Terminal },
    { value: 'sse', label: 'SSE', desc: '事件流', icon: Radio },
    { value: 'http', label: 'HTTP', desc: '流式 HTTP', icon: Globe },
]

export default function McpServerEdit() {
    const { id } = useParams()
    const navigate = useNavigate()
    const dispatch = useMcpServerDispatch()
    const toast = useToast()

    const isNew = !id || id === 'new'

    const [server, setServer] = useState({
        name: '',
        description: '',
        type: 'stdio',
        command: '',
        args: [],
        env: {},
        url: '',
        headers: {},
    })
    const [argsText, setArgsText] = useState('')
    const [envText, setEnvText] = useState('')
    const [headersText, setHeadersText] = useState('')
    const [loading, setLoading] = useState(!isNew)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (!isNew) {
            mcpServersApi.get(id)
                .then(data => {
                    setServer(data)
                    setArgsText((data.args || []).join('\n'))
                    setEnvText(
                        Object.entries(data.env || {}).map(([k, v]) => `${k}=${v}`).join('\n')
                    )
                    setHeadersText(
                        Object.entries(data.headers || {}).map(([k, v]) => `${k}: ${v}`).join('\n')
                    )
                    setLoading(false)
                })
                .catch(err => {
                    toast.error('加载失败: ' + err.message)
                    navigate('/mcp-servers')
                })
        }
    }, [id, isNew, navigate, toast])

    const handleSave = async () => {
        if (!server.name.trim()) {
            toast.warning('请输入服务器名称')
            return
        }

        if (server.type === 'stdio' && !server.command.trim()) {
            toast.warning('请输入命令')
            return
        }

        if ((server.type === 'sse' || server.type === 'http') && !server.url.trim()) {
            toast.warning('请输入 URL')
            return
        }

        setSaving(true)

        // Parse args from textarea
        const args = argsText.split('\n').map(s => s.trim()).filter(Boolean)

        // Parse env from textarea (KEY=VALUE per line)
        const env = {}
        envText.split('\n').forEach(line => {
            const trimmed = line.trim()
            if (!trimmed) return
            const idx = trimmed.indexOf('=')
            if (idx > 0) {
                env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim()
            }
        })

        // Parse headers from textarea (KEY: VALUE per line)
        const headers = {}
        headersText.split('\n').forEach(line => {
            const trimmed = line.trim()
            if (!trimmed) return
            const idx = trimmed.indexOf(':')
            if (idx > 0) {
                headers[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim()
            }
        })

        const payload = {
            name: server.name,
            description: server.description,
            type: server.type,
            command: server.command,
            args,
            env,
            url: server.url,
            headers,
        }

        try {
            if (isNew) {
                const result = await mcpServersApi.create(payload)
                dispatch({ type: 'ADD_MCP_SERVER', payload: result.server })
                toast.success('MCP 服务器创建成功')
            } else {
                const result = await mcpServersApi.update(id, payload)
                dispatch({ type: 'UPDATE_MCP_SERVER', payload: result.server })
                toast.success('MCP 服务器保存成功')
            }
            navigate('/mcp-servers')
        } catch (err) {
            toast.error('保存失败: ' + err.message)
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <>
                <Header title="编辑 MCP 服务器" />
                <div className="page-content">
                    <div style={{ maxWidth: 640 }}>
                        <div className="skeleton" style={{ height: 40, marginBottom: 16, borderRadius: 'var(--radius-md)' }} />
                        <div className="skeleton" style={{ height: 400, borderRadius: 'var(--radius-lg)' }} />
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header title={isNew ? '添加 MCP 服务器' : '编辑 MCP 服务器'} />
            <div className="page-content">
                <div className="flex items-center justify-between mb-md">
                    <button className="btn btn-ghost" onClick={() => navigate('/mcp-servers')}>
                        <ArrowLeft size={18} />
                        返回
                    </button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? <Loader2 size={18} className="spin-icon" /> : <Save size={18} />}
                        {saving ? '保存中...' : isNew ? '创建' : '保存'}
                    </button>
                </div>

                <div style={{ maxWidth: 640 }}>
                    <div className="card">
                        <div className="form-group">
                            <label className="form-label required" htmlFor="mcp-name">名称</label>
                            <input
                                id="mcp-name"
                                type="text"
                                className="form-input"
                                placeholder="例如: kubernetes-mcp-server"
                                value={server.name}
                                onChange={e => setServer(prev => ({ ...prev, name: e.target.value }))}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="mcp-desc">描述</label>
                            <textarea
                                id="mcp-desc"
                                className="form-textarea"
                                placeholder="服务器功能描述"
                                style={{ minHeight: 80 }}
                                value={server.description}
                                onChange={e => setServer(prev => ({ ...prev, description: e.target.value }))}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label required">连接类型</label>
                            <div className="type-options">
                                {TYPE_OPTIONS.map(opt => {
                                    const Icon = opt.icon
                                    return (
                                        <div
                                            key={opt.value}
                                            className={`type-option ${server.type === opt.value ? 'active' : ''}`}
                                            onClick={() => setServer(prev => ({ ...prev, type: opt.value }))}
                                            role="radio"
                                            aria-checked={server.type === opt.value}
                                            tabIndex={0}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault()
                                                    setServer(prev => ({ ...prev, type: opt.value }))
                                                }
                                            }}
                                        >
                                            <Icon size={20} />
                                            <div className="type-option-label">{opt.label}</div>
                                            <div className="type-option-desc">{opt.desc}</div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="section-divider" />

                        {server.type === 'stdio' && (
                            <>
                                <div className="form-group">
                                    <label className="form-label required" htmlFor="mcp-command">命令</label>
                                    <input
                                        id="mcp-command"
                                        type="text"
                                        className="form-input"
                                        placeholder="uvx 或 npx"
                                        style={{ fontFamily: 'var(--font-mono)' }}
                                        value={server.command}
                                        onChange={e => setServer(prev => ({ ...prev, command: e.target.value }))}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label" htmlFor="mcp-args">参数</label>
                                    <textarea
                                        id="mcp-args"
                                        className="form-textarea"
                                        placeholder={"每行一个参数，例如:\n-y\nkubernetes-mcp-server@0.0.58"}
                                        style={{ minHeight: 80, fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}
                                        value={argsText}
                                        onChange={e => setArgsText(e.target.value)}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label" htmlFor="mcp-env">环境变量</label>
                                    <textarea
                                        id="mcp-env"
                                        className="form-textarea"
                                        placeholder={"每行一个 KEY=VALUE，例如:\nKUBECONFIG=/path/to/config\nNODE_ENV=production"}
                                        style={{ minHeight: 80, fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}
                                        value={envText}
                                        onChange={e => setEnvText(e.target.value)}
                                    />
                                </div>
                            </>
                        )}

                        {(server.type === 'sse' || server.type === 'http') && (
                            <>
                                <div className="form-group">
                                    <label className="form-label required" htmlFor="mcp-url">URL</label>
                                    <input
                                        id="mcp-url"
                                        type="text"
                                        className="form-input"
                                        placeholder="http://localhost:3000/mcp"
                                        style={{ fontFamily: 'var(--font-mono)' }}
                                        value={server.url}
                                        onChange={e => setServer(prev => ({ ...prev, url: e.target.value }))}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label" htmlFor="mcp-headers">Headers</label>
                                    <textarea
                                        id="mcp-headers"
                                        className="form-textarea"
                                        placeholder={"每行一个 Key: Value，例如:\nAuthorization: Bearer token\nX-Custom: value"}
                                        style={{ minHeight: 80, fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}
                                        value={headersText}
                                        onChange={e => setHeadersText(e.target.value)}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .spin-icon {
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </>
    )
}
