import React, { createContext, useContext, useReducer, useEffect } from 'react'

const McpServerContext = createContext(null)
const McpServerDispatchContext = createContext(null)

function mcpServerReducer(state, action) {
    switch (action.type) {
        case 'SET_MCP_SERVERS':
            return { ...state, servers: action.payload, loading: false }
        case 'ADD_MCP_SERVER':
            return { ...state, servers: [...state.servers, action.payload] }
        case 'UPDATE_MCP_SERVER':
            return {
                ...state,
                servers: state.servers.map(s =>
                    s.id === action.payload.id ? action.payload : s
                )
            }
        case 'DELETE_MCP_SERVER':
            return {
                ...state,
                servers: state.servers.filter(s => s.id !== action.payload)
            }
        default:
            return state
    }
}

export const mcpServersApi = {
    async list() {
        const res = await fetch('/api/mcp-servers')
        if (!res.ok) throw new Error('Failed to fetch MCP servers')
        const data = await res.json()
        return data.servers || []
    },
    async get(id) {
        const res = await fetch(`/api/mcp-servers/${id}`)
        if (!res.ok) throw new Error('Failed to fetch MCP server')
        return res.json()
    },
    async create(server) {
        const res = await fetch('/api/mcp-servers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(server)
        })
        if (!res.ok) throw new Error('Failed to create MCP server')
        return res.json()
    },
    async update(id, server) {
        const res = await fetch(`/api/mcp-servers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(server)
        })
        if (!res.ok) throw new Error('Failed to update MCP server')
        return res.json()
    },
    async delete(id) {
        const res = await fetch(`/api/mcp-servers/${id}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete MCP server')
        return res.json()
    },
    async toggle(id) {
        const res = await fetch(`/api/mcp-servers/${id}/toggle`, { method: 'PATCH' })
        if (!res.ok) throw new Error('Failed to toggle MCP server')
        return res.json()
    }
}

export function McpServerProvider({ children }) {
    const [state, dispatch] = useReducer(mcpServerReducer, {
        servers: [],
        loading: true
    })

    useEffect(() => {
        mcpServersApi.list()
            .then(servers => {
                dispatch({ type: 'SET_MCP_SERVERS', payload: servers })
            })
            .catch(err => {
                console.error('Failed to load MCP servers:', err)
                dispatch({ type: 'SET_MCP_SERVERS', payload: [] })
            })
    }, [])

    return (
        <McpServerContext.Provider value={state}>
            <McpServerDispatchContext.Provider value={dispatch}>
                {children}
            </McpServerDispatchContext.Provider>
        </McpServerContext.Provider>
    )
}

export function useMcpServers() {
    return useContext(McpServerContext)
}

export function useMcpServerDispatch() {
    return useContext(McpServerDispatchContext)
}
