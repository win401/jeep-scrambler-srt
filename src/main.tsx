import {createRoot} from 'react-dom/client'
import '@fontsource/anton/latin-400.css'

const viewer=new URLSearchParams(location.search).has('studio')
if(viewer)document.title='Jeep Wrangler Scrambler SRT | 3D Studio'
const page=viewer?import('./Viewer'):import('./Story')
page.then(({default:App})=>createRoot(document.getElementById('root')!).render(<App/>))
