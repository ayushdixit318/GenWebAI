import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './Pages/Home.jsx';
import Login from './Pages/components/Login.jsx';
export const serverUrl = 'http://localhost:8000';
import useGetCurrentuser from './hooks/useGetCurrentuser.jsx';
import { useSelector } from 'react-redux';
import Dashboard from './Pages/Dashboard.jsx';
import Generate from './Pages/Generate.jsx';
import { Navigate } from 'react-router-dom';
import Editor from './Pages/Editor.jsx';
import LiveSite from './Pages/LiveSite.jsx';
import Pricing from './Pages/Pricing.jsx';

function App() {
  useGetCurrentuser();
  const { userData } = useSelector((state) => state.user);
  return (
    <BrowserRouter>
        <Routes>
            <Route path='/' element={<Home/>}/>
            <Route path='/dashboard' element={userData?<Dashboard/>:<Home/>} />
            <Route path='/generate' element={userData?<Generate/>:<Home/>} />
            <Route path='/editor/:id' element={userData?<Editor/>:<Home/>} />
            <Route path='/site/:id' element={<LiveSite/>} />
            <Route path='/pricing' element={<Pricing/>} />

        </Routes>
    </BrowserRouter>
  )
}

export default App