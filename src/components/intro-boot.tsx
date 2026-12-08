/** Runs before first paint: hides the home intro if it already played in this browser session. Server component. */
export function IntroBoot() {
  const js = `try{if(sessionStorage.getItem("sfl-intro")){var s=document.createElement("style");s.textContent=".sfl-intro{display:none!important}";document.head.appendChild(s)}else{window.__sflIntro=1}}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
