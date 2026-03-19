import { Bell, Search, User } from 'lucide-react'

export default function Header({ title, actions }) {
    return (
        <header className="header">
            <h1 className="header-title">{title}</h1>
            <div className="header-actions">
                {actions}
                <button className="btn btn-ghost" aria-label="搜索">
                    <Search size={18} />
                </button>
                <button className="btn btn-ghost" aria-label="通知">
                    <Bell size={18} />
                </button>
                <button className="btn btn-ghost" aria-label="用户菜单">
                    <User size={18} />
                </button>
            </div>
        </header>
    )
}
