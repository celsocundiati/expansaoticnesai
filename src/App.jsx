import { useState } from 'react'
import Expansao from './componentes/ex'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Expansao/>
    </>
  )
}

export default App
