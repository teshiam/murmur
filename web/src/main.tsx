import { createRoot } from 'react-dom/client'
import { App } from './App'
import { connect, seed } from './bridge'
import './styles.css'

const n = Number(new URLSearchParams(location.search).get('seed'))
const bridge = n ? (seed(n), { send: () => {} }) : connect()
createRoot(document.getElementById('root')!).render(<App bridge={bridge} />)
