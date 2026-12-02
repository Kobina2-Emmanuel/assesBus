import { useEffect } from 'react'

export default function useDarkBody() {
  useEffect(() => {
    const prev = document.body.style.backgroundColor
    document.body.style.backgroundColor = '#050505'
    return () => {
      document.body.style.backgroundColor = prev
    }
  }, [])
}