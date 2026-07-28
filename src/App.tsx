import { Outlet, Route, Routes } from 'react-router-dom'
import { AuthGate } from '@/app/auth-context'
import { LoginPage } from '@/features/auth/LoginPage'
import HomePage from '@/features/home/HomePage'
import FolderPage from '@/features/folder/FolderPage'
import FileViewerPage from '@/features/file-viewer/FileViewerPage'
import SharePage from '@/features/share/SharePage'
import NotFoundPage from '@/features/not-found/NotFoundPage'

/** In local mode the gate passes straight through, so one tree serves both. */
function PrivateRoutes() {
  return (
    <AuthGate fallback={<LoginPage />}>
      <Outlet />
    </AuthGate>
  )
}

export default function App() {
  return (
    <Routes>
      {/* share links are public: they must resolve without a session */}
      <Route path="/s/:token" element={<SharePage />} />
      <Route path="/s/:token/n/:nodeId" element={<SharePage />} />
      <Route element={<PrivateRoutes />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/d/:dataroomId" element={<FolderPage />} />
        <Route path="/d/:dataroomId/folder/:folderId" element={<FolderPage />} />
        <Route path="/d/:dataroomId/file/:fileId" element={<FileViewerPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
