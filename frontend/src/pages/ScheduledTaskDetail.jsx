import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Edit, Trash2, Play, Pause, Clock, CheckCircle, XCircle, AlertCircle, Loader, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Header from '../components/Layout/Header'
import { scheduledTasksApi, useScheduledTaskDispatch } from '../context/ScheduledTaskContext'
import { useAgents } from '../context/AgentContext'

export default function ScheduledTaskDetail() {
    const navigate = useNavigate()
    const { taskId } = useParams()
    const dispatch = useScheduledTaskDispatch()
    const { agents } = useAgents()

    const [task, setTask] = useState(null)
    const [executions, setExecutions] = useState([])
    const [selectedExecution, setSelectedExecution] = useState(null)
    const [loading, setLoading] = useState(true)

    // 实时执行面板状态
    const [activeExecution, setActiveExecution] = useState(null) // { id, status }
    const [streamContent, setStreamContent] = useState('')
    const streamEndRef = useRef(null)

    const loadTaskAndExecutions = useCallback(async () => {
        try {
            const [taskData, executionsData] = await Promise.all([
                scheduledTasksApi.get(taskId),
                scheduledTasksApi.getExecutions(taskId, { limit: 50 })
            ])
            setTask(taskData)
            setExecutions(executionsData.executions || [])
            setLoading(false)
        } catch (err) {
            console.error('Failed to load task:', err)
            alert('加载失败: ' + err.message)
            navigate('/scheduled-tasks')
        }
    }, [taskId, navigate])

    useEffect(() => {
        loadTaskAndExecutions()
    }, [loadTaskAndExecutions])

    // 自动滚动实时面板到底部
    useEffect(() => {
        if (streamEndRef.current) {
            streamEndRef.current.scrollIntoView({ behavior: 'smooth' })
        }
    }, [streamContent])

    const handleToggleEnabled = async () => {
        try {
            const updatedTask = task.enabled
                ? await scheduledTasksApi.disable(task.id)
                : await scheduledTasksApi.enable(task.id)
            setTask(updatedTask)
            dispatch({ type: 'UPDATE_TASK', payload: updatedTask })
        } catch (err) {
            console.error('Failed to toggle task:', err)
            alert('操作失败: ' + err.message)
        }
    }

    const handleTrigger = async () => {
        try {
            const data = await scheduledTasksApi.trigger(task.id)
            const executionId = data.executionId

            // 设置活跃执行，打开实时面板
            setActiveExecution({ id: executionId, status: 'running' })
            setStreamContent('')

            // 连接 SSE
            const response = await fetch(`/api/scheduled-tasks/${task.id}/executions/${executionId}/stream`)
            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                buffer += decoder.decode(value, { stream: true })
                const lines = buffer.split('\n')
                buffer = lines.pop() || ''

                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue
                    const rawData = line.slice(6)
                    if (rawData === '[DONE]') continue

                    try {
                        const parsed = JSON.parse(rawData)
                        if (parsed.type === 'delta') {
                            setStreamContent(prev => prev + parsed.content)
                        } else if (parsed.type === 'text') {
                            setStreamContent(prev => prev + parsed.content)
                        } else if (parsed.type === 'tool_start') {
                            setStreamContent(prev => prev + `\n\n> 正在调用 **${parsed.name}** ...\n\n`)
                        } else if (parsed.type === 'status') {
                            setActiveExecution(prev => ({ ...prev, status: parsed.status }))
                            if (parsed.status === 'failed' && parsed.error) {
                                setStreamContent(prev => prev + `\n\n**错误**: ${parsed.error}`)
                            }
                            if (parsed.status === 'success' || parsed.status === 'failed') {
                                // 执行结束，刷新执行历史和任务信息
                                loadTaskAndExecutions()
                            }
                        } else if (parsed.type === 'error') {
                            setStreamContent(prev => prev + `\n\n**错误**: ${parsed.content}`)
                        }
                    } catch {
                        // 忽略解析错误
                    }
                }
            }
        } catch (err) {
            console.error('Failed to trigger task:', err)
            setActiveExecution(prev => prev ? { ...prev, status: 'failed' } : null)
            alert('触发失败: ' + err.message)
        }
    }

    const handleDelete = async () => {
        if (!confirm(`确定要删除定时任务 "${task.name}" 吗？`)) return

        try {
            await scheduledTasksApi.delete(task.id)
            dispatch({ type: 'DELETE_TASK', payload: task.id })
            navigate('/scheduled-tasks')
        } catch (err) {
            console.error('Failed to delete task:', err)
            alert('删除失败: ' + err.message)
        }
    }

    const handleViewExecution = async (execution) => {
        try {
            const details = await scheduledTasksApi.getExecution(taskId, execution.id)
            setSelectedExecution(details)
        } catch (err) {
            console.error('Failed to load execution:', err)
            alert('加载失败: ' + err.message)
        }
    }

    const formatDateTime = (dateStr) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        })
    }

    const formatDuration = (startTime, endTime) => {
        if (!startTime || !endTime) return '-'
        const duration = new Date(endTime) - new Date(startTime)
        return `${(duration / 1000).toFixed(1)}s`
    }

    const getStatusIcon = (status) => {
        switch (status) {
            case 'success':
                return <CheckCircle size={16} className="text-success" />
            case 'failed':
                return <XCircle size={16} className="text-danger" />
            case 'running':
                return <Clock size={16} className="text-warning" />
            default:
                return <AlertCircle size={16} className="text-secondary" />
        }
    }

    const getStatusText = (status) => {
        const statusMap = {
            pending: '等待中',
            running: '运行中',
            success: '成功',
            failed: '失败'
        }
        return statusMap[status] || status
    }

    const getAgentName = (agentId) => {
        const agent = agents.find(a => a.id === agentId)
        return agent ? agent.name : agentId
    }

    if (loading) {
        return (
            <>
                <Header title="任务详情" />
                <div className="page-content">
                    <div className="loading-placeholder">
                        加载中...
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header title="任务详情" />
            <div className="page-content">
                <div className="card mb-md">
                    <div className="flex items-start justify-between mb-md">
                        <div>
                            <h2 className="text-xl font-bold mb-sm">{task.name}</h2>
                            {task.description && (
                                <p className="text-secondary mb-md">{task.description}</p>
                            )}
                        </div>
                        <div className="flex items-center gap-sm">
                            <button
                                className="btn btn-sm btn-secondary"
                                onClick={handleToggleEnabled}
                                aria-label={task.enabled ? '禁用任务' : '启用任务'}
                            >
                                {task.enabled ? <Pause size={16} /> : <Play size={16} />}
                                {task.enabled ? '禁用' : '启用'}
                            </button>
                            <button
                                className="btn btn-sm btn-secondary"
                                onClick={handleTrigger}
                                disabled={activeExecution?.status === 'running'}
                                aria-label="立即执行任务"
                            >
                                {activeExecution?.status === 'running' ? (
                                    <Loader size={16} className="spin-icon" />
                                ) : (
                                    <Play size={16} />
                                )}
                                {activeExecution?.status === 'running' ? '执行中...' : '立即执行'}
                            </button>
                            <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => navigate(`/scheduled-tasks/${task.id}/edit`)}
                                aria-label="编辑任务"
                            >
                                <Edit size={16} />
                                编辑
                            </button>
                            <button
                                className="btn btn-sm btn-danger"
                                onClick={handleDelete}
                                aria-label="删除任务"
                            >
                                <Trash2 size={16} />
                                删除
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-md">
                        <div>
                            <div className="text-sm text-secondary mb-xs">Agent</div>
                            <div className="font-medium">{getAgentName(task.agentId)}</div>
                        </div>
                        <div>
                            <div className="text-sm text-secondary mb-xs">状态</div>
                            <span className={`badge ${task.enabled ? 'badge-success' : 'badge-secondary'}`}>
                                {task.enabled ? '已启用' : '已禁用'}
                            </span>
                        </div>
                        <div>
                            <div className="text-sm text-secondary mb-xs">Cron 表达式</div>
                            <code className="code-inline">{task.cronExpression}</code>
                        </div>
                        <div>
                            <div className="text-sm text-secondary mb-xs">创建时间</div>
                            <div>{formatDateTime(task.createdAt)}</div>
                        </div>
                        <div>
                            <div className="text-sm text-secondary mb-xs">上次执行</div>
                            <div>{formatDateTime(task.lastExecutedAt)}</div>
                        </div>
                        <div>
                            <div className="text-sm text-secondary mb-xs">下次执行</div>
                            <div>{formatDateTime(task.nextExecutionAt)}</div>
                        </div>
                    </div>

                    <div className="mt-md">
                        <div className="text-sm text-secondary mb-xs">提示词</div>
                        <div className="prompt-block">
                            {task.prompt}
                        </div>
                    </div>
                </div>

                {/* 实时执行面板 */}
                {activeExecution && (
                    <div className="card mb-md">
                        <div className="flex items-center justify-between mb-md">
                            <div className="flex items-center gap-sm">
                                {activeExecution.status === 'running' ? (
                                    <Loader size={18} className="text-warning spin-icon" />
                                ) : activeExecution.status === 'success' ? (
                                    <CheckCircle size={18} className="text-success" />
                                ) : (
                                    <XCircle size={18} className="text-danger" />
                                )}
                                <h3 className="text-lg font-bold">
                                    {activeExecution.status === 'running' ? '正在执行...' :
                                     activeExecution.status === 'success' ? '执行完成' : '执行失败'}
                                </h3>
                                <span className="text-sm text-secondary">{activeExecution.id}</span>
                            </div>
                            {activeExecution.status !== 'running' && (
                                <button
                                    className="btn btn-sm btn-ghost"
                                    onClick={() => setActiveExecution(null)}
                                    aria-label="关闭执行面板"
                                >
                                    关闭
                                </button>
                            )}
                        </div>
                        <div
                            className="p-md rounded border stream-panel"
                            aria-live="polite"
                        >
                            {streamContent ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {streamContent}
                                </ReactMarkdown>
                            ) : (
                                <div className="flex items-center gap-sm text-secondary">
                                    <Loader size={14} className="spin-icon" />
                                    等待 Agent 响应...
                                </div>
                            )}
                            <div ref={streamEndRef} />
                        </div>
                    </div>
                )}

                <div className="card">
                    <h3 className="text-lg font-bold mb-md">执行历史</h3>

                    {executions.length === 0 ? (
                        <div className="empty-state">
                            <Clock size={48} className="empty-state-icon" />
                            <div className="empty-state-title">暂无执行记录</div>
                            <div className="empty-state-description">该任务还未执行过</div>
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">状态</th>
                                        <th scope="col">开始时间</th>
                                        <th scope="col">结束时间</th>
                                        <th scope="col">耗时</th>
                                        <th scope="col">操作</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {executions.map(execution => (
                                        <tr key={execution.id}>
                                            <td>
                                                <div className="flex items-center gap-sm">
                                                    {getStatusIcon(execution.status)}
                                                    <span>{getStatusText(execution.status)}</span>
                                                </div>
                                            </td>
                                            <td className="text-sm">{formatDateTime(execution.startTime)}</td>
                                            <td className="text-sm">{formatDateTime(execution.endTime)}</td>
                                            <td className="text-sm">
                                                {formatDuration(execution.startTime, execution.endTime)}
                                            </td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-ghost"
                                                    onClick={() => handleViewExecution(execution)}
                                                    aria-label="查看执行详情"
                                                >
                                                    查看详情
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {selectedExecution && (
                    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setSelectedExecution(null)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                            <div className="modal-header">
                                <h3>执行详情</h3>
                                <button
                                    className="btn btn-sm btn-ghost"
                                    onClick={() => setSelectedExecution(null)}
                                    aria-label="关闭详情"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="modal-body" style={{ overflow: 'auto', flex: 1 }}>
                                <div className="mb-md">
                                    <div className="text-sm text-secondary mb-xs">状态</div>
                                    <div className="flex items-center gap-sm">
                                        {getStatusIcon(selectedExecution.status)}
                                        <span>{getStatusText(selectedExecution.status)}</span>
                                    </div>
                                </div>
                                <div className="mb-md">
                                    <div className="text-sm text-secondary mb-xs">执行时间</div>
                                    <div>{formatDateTime(selectedExecution.startTime)} - {formatDateTime(selectedExecution.endTime)}</div>
                                    <div className="text-sm">
                                        耗时: {formatDuration(selectedExecution.startTime, selectedExecution.endTime)}
                                    </div>
                                </div>
                                {selectedExecution.error && (
                                    <div className="mb-md">
                                        <div className="text-sm text-secondary mb-xs">错误信息</div>
                                        <div className="p-md bg-red-50 text-danger rounded border border-red-200">
                                            {selectedExecution.error}
                                        </div>
                                    </div>
                                )}
                                {selectedExecution.result && (() => {
                                    const msgs = selectedExecution.result.messages || []
                                    const lastMsg = msgs.filter(m => m.role === 'assistant').pop()
                                    return (
                                        <div>
                                            <div className="text-sm text-secondary mb-xs">执行结果</div>
                                            {lastMsg ? (
                                                <div className="p-md bg-gray-50 rounded border">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {lastMsg.content}
                                                    </ReactMarkdown>
                                                </div>
                                            ) : selectedExecution.result.summary ? (
                                                <div className="p-md bg-gray-50 rounded border">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {selectedExecution.result.summary}
                                                    </ReactMarkdown>
                                                </div>
                                            ) : null}
                                        </div>
                                    )
                                })()}
                            </div>
                        </div>
                    </div>
                )}
            </div>

        </>
    )
}
