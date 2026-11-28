import { useEffect,useState } from "react";
export function useTheme(){
 const [dark,setDark]=useState(true);
 useEffect(()=>{const sync=()=>setDark(localStorage.getItem("karya-theme")!=="light");sync();window.addEventListener("karya-theme-change",sync);return()=>window.removeEventListener("karya-theme-change",sync);},[]);
 useEffect(()=>{document.documentElement.classList.toggle("dark",dark);},[dark]);
 return {dark,toggle:()=>{localStorage.setItem("karya-theme",dark?"light":"dark");window.dispatchEvent(new Event("karya-theme-change"));}};
}
