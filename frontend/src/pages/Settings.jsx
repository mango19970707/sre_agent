import { useState, useEffect } from 'react'
import { Save, Github, HardDrive, Check, AlertCircle } from 'lucide-react'
import Header from '../components/Layout/Header'

export default function Settings() {
    const [config, setConfig] = useState({
        type: 'local',
        github_token: '',
        github_owner: '',
        github_repo: '',
        github_branch: 'main'
    })
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState(null)

    useEffect(() => {
        fetch('/api/storage/config')
            .then(res => res.json())
            .then(data => {
                setConfig(prev => ({ ...prev, ...data }))
                setLoading(false)
            })
            .catch(err => {
                console.error('Failed to load config:', err)
                setLoading(false)
            })
    }, [])

    const handleSave = async () => {
        setSaving(true)
        setMessage(null)
        
        try {
            const res = await fetch('/api/storage/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config)
            })
            
            if (res.ok) {
                setMessage({ type: 'success', text: '配置已保存' })
            } else {
                const data = await res.json()
                setMessage({ type: 'error', text: data.detail || '保存失败' })
            }
        } catch (err) {
            setMessage({ type: 'error', text: '保存失败: ' + err.message })
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <>
                <Header title="设置" />
                <div className="page-content">
                    <div className="loading-placeholder">加载中...</div>
                </div>
            </>
        )
    }

    return (
        <>
            <Header title="设置" />
            <div className="page-content">
                <div className="settings-container">
                    <section className="settings-section">
                        <h2>存储配置</h2>
                        <p className="section-desc">选择数据存储位置，支持本地存储或 GitHub 仓库</p>
                        
                        <div className="storage-options" role="radiogroup">
                            <label
                                className={`storage-option ${config.type === 'local' ? 'active' : ''}`}
                                onClick={() => setConfig(prev => ({ ...prev, type: 'local' }))}
                                role="radio"
                                aria-checked={config.type === 'local'}
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault()
                                        setConfig(prev => ({ ...prev, type: 'local' }))
                                    }
                                }}
                            >
                                <div className="option-icon">
                                    <HardDrive size={24} />
                                </div>
                                <div className="option-info">
                                    <div className="option-title">本地存储</div>
                                    <div className="option-desc">数据保存在服务器本地文件系统</div>
                                </div>
                                {config.type === 'local' && <Check size={20} className="option-check" />}
                            </label>

                            <label
                                className={`storage-option ${config.type === 'github' ? 'active' : ''}`}
                                onClick={() => setConfig(prev => ({ ...prev, type: 'github' }))}
                                role="radio"
                                aria-checked={config.type === 'github'}
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault()
                                        setConfig(prev => ({ ...prev, type: 'github' }))
                                    }
                                }}
                            >
                                <div className="option-icon">
                                    <Github size={24} />
                                </div>
                                <div className="option-info">
                                    <div className="option-title">GitHub 仓库</div>
                                    <div className="option-desc">数据保存到 GitHub，支持版本控制和协作</div>
                                </div>
                                {config.type === 'github' && <Check size={20} className="option-check" />}
                            </label>
                        </div>

                        {config.type === 'github' && (
                            <div className="github-config">
                                <div className="form-group">
                                    <label className="form-label" htmlFor="github-token">Personal Access Token</label>
                                    <input
                                        id="github-token"
                                        type="password"
                                        className="form-input"
                                        placeholder="ghp_xxxxxxxxxxxx"
                                        value={config.github_token}
                                        onChange={e => setConfig(prev => ({ ...prev, github_token: e.target.value }))}
                                    />
                                    <div className="form-hint">
                                        需要 repo 权限，<a href="https://github.com/settings/tokens/new" target="_blank" rel="noopener noreferrer">创建 Token</a>
                                    </div>
                                </div>
                                
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label" htmlFor="github-owner">Owner</label>
                                        <input
                                            id="github-owner"
                                            type="text"
                                            className="form-input"
                                            placeholder="用户名或组织名"
                                            value={config.github_owner}
                                            onChange={e => setConfig(prev => ({ ...prev, github_owner: e.target.value }))}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label" htmlFor="github-repo">Repository</label>
                                        <input
                                            id="github-repo"
                                            type="text"
                                            className="form-input"
                                            placeholder="仓库名"
                                            value={config.github_repo}
                                            onChange={e => setConfig(prev => ({ ...prev, github_repo: e.target.value }))}
                                        />
                                    </div>
                                </div>
                                
                                <div className="form-group">
                                    <label className="form-label" htmlFor="github-branch">Branch</label>
                                    <input
                                        id="github-branch"
                                        type="text"
                                        className="form-input"
                                        placeholder="main"
                                        value={config.github_branch}
                                        onChange={e => setConfig(prev => ({ ...prev, github_branch: e.target.value }))}
                                    />
                                </div>
                            </div>
                        )}

                        {message && (
                            <div className={`message ${message.type}`} aria-live="polite">
                                {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
                                {message.text}
                            </div>
                        )}

                        <div className="settings-actions">
                            <button
                                className="btn btn-primary"
                                onClick={handleSave}
                                disabled={saving}
                                aria-label="保存存储配置"
                            >
                                <Save size={18} />
                                {saving ? '保存中...' : '保存配置'}
                            </button>
                        </div>
                    </section>
                </div>
            </div>

        </>
    )
}
