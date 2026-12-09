import Navbar from './Navbar'
import Footer from './Footer'
import StageCurtains from './StageCurtains'
import './AppLayout.css'

export default function AppLayout({ children }) {
  return (
    <div className="app">
      <StageCurtains />
      <Navbar />
      <main className="app-main">{children}</main>
      <Footer />
    </div>
  )
}