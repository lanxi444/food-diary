import {fileURLToPath,URL} from 'node:url'
import tailwind from '@tailwindcss/vite'
export default {base:'./',plugins:[tailwind()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}}
