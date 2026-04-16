import axios from 'axios'
import React from 'react'
import { useEffect } from 'react'
import { serverUrl } from '../App'
import { useDispatch } from 'react-redux'
import { setUserData } from '../redux/userSlice'

function useGetCurrentUser() {
    const dispatch=useDispatch()
    useEffect(() => {
        const getCurrentUser = async () => {
            try {
              const result=await axios.get(`${serverUrl}/api/user/me`,{withCredentials:true})
              if(result.data && result.data.user) {
                dispatch(setUserData(result.data.user))
              }
            } catch (error) {
                console.log("Error fetching current user:", error)
            }
        }
        getCurrentUser()
    }, [dispatch])
}

export default useGetCurrentUser
