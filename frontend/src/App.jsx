import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Jobs from './pages/Jobs.jsx';
import JobDetail from './pages/JobDetail.jsx';
import PostJob from './pages/PostJob.jsx';
import Freelancers from './pages/Freelancers.jsx';
import Profile from './pages/Profile.jsx';
import EditProfile from './pages/EditProfile.jsx';
import SkillLab from './pages/SkillLab.jsx';
import Messages from './pages/Messages.jsx';
import Dashboard from './pages/Dashboard.jsx';

function Private({ children, role }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="jobs/new" element={<Private role="client"><PostJob /></Private>} />
        <Route path="jobs/:id" element={<JobDetail />} />
        <Route path="freelancers" element={<Freelancers />} />
        <Route path="freelancers/:id" element={<Profile />} />
        <Route path="profile" element={<Private><EditProfile /></Private>} />
        <Route path="skill-lab" element={<Private role="freelancer"><SkillLab /></Private>} />
        <Route path="messages" element={<Private><Messages /></Private>} />
        <Route path="messages/:otherId" element={<Private><Messages /></Private>} />
        <Route path="dashboard" element={<Private><Dashboard /></Private>} />
        <Route
          path="*"
          element={
            <div className="wrap page empty">
              <h3>This page doesn’t exist</h3>
              <p>The link may be old. Head back to the job board.</p>
              <a className="btn btn-primary" href="/jobs">Browse jobs</a>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
