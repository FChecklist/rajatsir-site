import { Layout } from './components/Layout'
import { findRoute } from './routes'

export function App({ path }: { path: string }) {
  const route = findRoute(path)
  return (
    <Layout phone={route.phone} path={route.path}>
      {route.element()}
    </Layout>
  )
}
