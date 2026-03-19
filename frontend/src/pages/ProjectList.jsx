import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FolderOpen, Trash2, Bot, Network } from 'lucide-react'
import Header from '../components/Layout/Header'
import { useProjects, useProjectDispatch, projectsApi } from '../context/ProjectContext'
import { useAgents } from '../context/AgentContext'
import { useToast } from '../context/ToastContext'

export default function ProjectList() {
    const navigate = useNavigate()
    const { projects, loading } = useProjects()
    const { agents } = useAgents()
    const dispatch = useProjectDispatch()
    const toast = useToast()
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [newProject, setNewProject] = useState({ name: '', description: '' })

    const handleCreate = async () => {
        if (!newProject.name.trim()) return
        try {
            const res = await projectsApi.create(newProject)
            dispatch({ type: 'ADD_PROJECT', payload: res.project })
            setShowCreateModal(false)
            setNewProject({ name: '', description: '' })
            navigate(`/projects/${res.project.id}`)
        } catch (err) {
            toast.error('创建项目失败: ' + err.message)
        }
    }

    const handleDelete = async (e, project) => {
        e.stopPropagation()
        if (!confirm(`确定删除项目 "${project.name}"？`)) return
        try {
            await projectsApi.delete(project.id)
            dispatch({ type: 'DELETE_PROJECT', payload: project.id })
            toast.success('项目已删除')
        } catch (err) {
            toast.error('删除项目失败: ' + err.message)
        }
    }

    const getProjectAgentCount = (projectId) => {
        return agents.filter(a => a.projectId === projectId).length
    }

    if (loading) {
        return (
            <>
                <Header title="项目" />
                <div className="page-content">
                    <div className="page-header">
                        <div className="page-title-block">
                            <h2>我的项目</h2>
                            <p>每个项目包含独立的智能体和服务拓扑</p>
                        </div>
                    </div>
                    <div className="project-grid">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="project-card skeleton-card">
                                <div className="project-card-header">
                                    <div className="skeleton skeleton-avatar" />
                                    <div className="project-card-info">
                                        <div className="skeleton skeleton-line" style={{ width: '70%' }} />
                                        <div className="skeleton skeleton-line skeleton-line-short" />
                                    </div>
                                </div>
                                <div className="skeleton skeleton-line" style={{ marginTop: 16 }} />
                                <div className="skeleton skeleton-line skeleton-line-short" />
                            </div>
                        ))}
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header title="项目" />
            <div className="page-content">
                <div className="page-header">
                    <div className="page-title-block">
                        <h2>我的项目</h2>
                        <p>每个项目包含独立的智能体和服务拓扑</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                        <Plus size={18} />
                        新建项目
                    </button>
                </div>

                {projects.length === 0 ? (
                    <div className="empty-state">
                        <FolderOpen size={48} strokeWidth={1.5} />
                        <h3>还没有项目</h3>
                        <p>创建一个项目开始使用智能运维助手</p>
                        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                            <Plus size={18} />
                            创建第一个项目
                        </button>
                    </div>
                ) : (
                    <div className="project-grid">
                        {projects.map(project => (
                            <div
                                key={project.id}
                                className="project-card"
                                onClick={() => navigate(`/projects/${project.id}`)}
                            >
                                <div className="project-card-header">
                                    <div className="project-card-icon">
                                        <FolderOpen size={28} />
                                    </div>
                                    <div className="project-card-info">
                                        <h3>{project.name}</h3>
                                        <p>{project.description || '暂无描述'}</p>
                                    </div>
                                </div>
                                <div className="project-stats">
                                    <div className="stat-item">
                                        <Bot size={16} />
                                        <span>{getProjectAgentCount(project.id)} 个智能体</span>
                                    </div>
                                    <div className="stat-item">
                                        <Network size={16} />
                                        <span>{project.topology?.nodes?.length || 0} 个服务</span>
                                    </div>
                                </div>
                                <div className="project-card-footer">
                                    <span className="project-date">
                                        创建于 {new Date(project.createdAt).toLocaleDateString('zh-CN')}
                                    </span>
                                    <button
                                        className="btn btn-ghost btn-sm text-danger"
                                        onClick={(e) => handleDelete(e, project)}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showCreateModal && (
                <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
                        <h3>新建项目</h3>
                        <div className="form-group">
                            <label className="form-label" htmlFor="project-name">项目名称</label>
                            <input
                                id="project-name"
                                type="text"
                                className="form-input"
                                placeholder="例如：电商平台运维"
                                value={newProject.name}
                                onChange={e => setNewProject({ ...newProject, name: e.target.value })}
                                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                                autoFocus
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="project-desc">描述（可选）</label>
                            <textarea
                                id="project-desc"
                                className="form-input"
                                placeholder="简单描述这个项目"
                                rows={3}
                                value={newProject.description}
                                onChange={e => setNewProject({ ...newProject, description: e.target.value })}
                            />
                        </div>
                        <div className="modal-actions">
                            <button className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>
                                取消
                            </button>
                            <button className="btn btn-primary" onClick={handleCreate}>
                                创建
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
