import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Network, Bot, Trash2, MessageSquare, Settings, Edit2, Check, X } from 'lucide-react'
import Header from '../components/Layout/Header'
import { useProjects, useProjectDispatch, projectsApi } from '../context/ProjectContext'
import { useAgents, useAgentDispatch, agentsApi } from '../context/AgentContext'
import { useToast } from '../context/ToastContext'

export default function ProjectDetail() {
    const { projectId } = useParams()
    const navigate = useNavigate()
    const { projects } = useProjects()
    const projectDispatch = useProjectDispatch()
    const { agents } = useAgents()
    const agentDispatch = useAgentDispatch()
    const toast = useToast()

    const [activeTab, setActiveTab] = useState('agents')
    const [isEditing, setIsEditing] = useState(false)
    const [editName, setEditName] = useState('')
    const [editDescription, setEditDescription] = useState('')

    const project = projects.find(p => p.id === projectId)
    const projectAgents = agents.filter(a => a.projectId === projectId)

    useEffect(() => {
        if (project) {
            projectDispatch({ type: 'SET_CURRENT_PROJECT', payload: project })
            setEditName(project.name)
            setEditDescription(project.description || '')
        }
    }, [project, projectDispatch])

    const handleStartEdit = () => {
        setEditName(project.name)
        setEditDescription(project.description || '')
        setIsEditing(true)
    }

    const handleCancelEdit = () => {
        setIsEditing(false)
        setEditName(project.name)
        setEditDescription(project.description || '')
    }

    const handleSaveEdit = async () => {
        try {
            const result = await projectsApi.update(projectId, {
                name: editName,
                description: editDescription
            })
            projectDispatch({ type: 'UPDATE_PROJECT', payload: result.project })
            setIsEditing(false)
            toast.success('项目信息已更新')
        } catch (err) {
            toast.error('更新失败: ' + err.message)
        }
    }

    const handleDeleteAgent = async (agent) => {
        if (!confirm(`确定删除智能体 "${agent.name}"？`)) return
        try {
            await agentsApi.delete(agent.id)
            agentDispatch({ type: 'DELETE_AGENT', payload: agent.id })
        } catch (err) {
            toast.error('删除智能体失败: ' + err.message)
        }
    }

    if (!project) {
        return (
            <>
                <Header title="项目详情" />
                <div className="page-content">
                    <div className="empty-state">项目不存在</div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header title={isEditing ? '编辑项目' : project.name} />
            <div className="project-detail">
                {/* 顶部导航 */}
                <div className="detail-header">
                    <button className="btn btn-ghost" onClick={() => navigate('/projects')}>
                        <ArrowLeft size={18} />
                        返回项目列表
                    </button>
                    <div className="project-meta">
                        {isEditing ? (
                            <div className="edit-actions">
                                <button className="btn btn-ghost btn-sm" onClick={handleCancelEdit} aria-label="取消编辑">
                                    <X size={16} />
                                    取消
                                </button>
                                <button className="btn btn-primary btn-sm" onClick={handleSaveEdit} aria-label="保存项目">
                                    <Check size={16} />
                                    保存
                                </button>
                            </div>
                        ) : (
                            <button className="btn btn-ghost btn-sm" onClick={handleStartEdit} aria-label="编辑项目">
                                <Edit2 size={16} />
                                编辑项目
                            </button>
                        )}
                    </div>
                </div>

                {/* 项目信息编辑区 */}
                {isEditing && (
                    <div className="edit-section">
                        <div className="form-group">
                            <label htmlFor="edit-name">项目名称</label>
                            <input
                                id="edit-name"
                                type="text"
                                className="form-input"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="输入项目名称"
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="edit-desc">项目描述</label>
                            <textarea
                                id="edit-desc"
                                className="form-textarea"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                placeholder="输入项目描述"
                                rows={3}
                            />
                        </div>
                    </div>
                )}

                {/* 项目信息显示区 */}
                {!isEditing && project.description && (
                    <div className="info-section">
                        <span className="project-desc">{project.description}</span>
                    </div>
                )}

                {/* Tab 切换 */}
                <div className="detail-tabs" role="tablist">
                    <button
                        className={`tab-btn ${activeTab === 'agents' ? 'active' : ''}`}
                        onClick={() => setActiveTab('agents')}
                        role="tab"
                        aria-selected={activeTab === 'agents'}
                    >
                        <Bot size={18} />
                        智能体
                        <span className="tab-count">{projectAgents.length}</span>
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'topology' ? 'active' : ''}`}
                        onClick={() => setActiveTab('topology')}
                        role="tab"
                        aria-selected={activeTab === 'topology'}
                    >
                        <Network size={18} />
                        服务拓扑
                    </button>
                </div>

                {/* 内容区 */}
                <div className="detail-content" role="tabpanel">
                    {activeTab === 'agents' && (
                        <div className="agents-section">
                            <div className="section-header">
                                <h3>项目智能体</h3>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => navigate(`/projects/${projectId}/agents/new`)}
                                >
                                    <Plus size={18} />
                                    创建智能体
                                </button>
                            </div>

                            {projectAgents.length === 0 ? (
                                <div className="empty-state">
                                    <Bot size={40} strokeWidth={1.5} />
                                    <p>该项目还没有智能体</p>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate(`/projects/${projectId}/agents/new`)}
                                    >
                                        <Plus size={18} />
                                        创建第一个智能体
                                    </button>
                                </div>
                            ) : (
                                <div className="agent-list">
                                    {projectAgents.map(agent => (
                                        <div key={agent.id} className="agent-item">
                                            <div className="agent-avatar">{agent.avatar || '🤖'}</div>
                                            <div className="agent-info">
                                                <div className="agent-name">{agent.name}</div>
                                                <div className="agent-desc">{agent.description || '暂无描述'}</div>
                                            </div>
                                            <div className="agent-actions">
                                                <button
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => navigate(`/agents/${agent.id}/chat`)}
                                                    title="对话"
                                                    aria-label={`与${agent.name}对话`}
                                                >
                                                    <MessageSquare size={16} />
                                                </button>
                                                <button
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => navigate(`/agents/${agent.id}`)}
                                                    title="编辑"
                                                    aria-label={`编辑${agent.name}`}
                                                >
                                                    <Settings size={16} />
                                                </button>
                                                <button
                                                    className="btn btn-ghost btn-sm text-danger"
                                                    onClick={() => handleDeleteAgent(agent)}
                                                    title="删除"
                                                    aria-label={`删除${agent.name}`}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'topology' && (
                        <div className="topology-section">
                            <div className="section-header">
                                <h3>服务拓扑</h3>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => navigate(`/projects/${projectId}/topology`)}
                                >
                                    <Network size={18} />
                                    编辑拓扑
                                </button>
                            </div>

                            <div className="topology-preview">
                                {project.topology?.nodes?.length > 0 ? (
                                    <div className="topology-summary">
                                        <div className="summary-item">
                                            <span className="summary-value">{project.topology.nodes.length}</span>
                                            <span className="summary-label">服务节点</span>
                                        </div>
                                        <div className="summary-item">
                                            <span className="summary-value">{project.topology.edges?.length || 0}</span>
                                            <span className="summary-label">连接关系</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="empty-state">
                                        <Network size={40} strokeWidth={1.5} />
                                        <p>还没有配置服务拓扑</p>
                                        <p className="text-sm text-muted">服务拓扑帮助智能体理解项目架构</p>
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => navigate(`/projects/${projectId}/topology`)}
                                        >
                                            <Plus size={18} />
                                            配置拓扑
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}
