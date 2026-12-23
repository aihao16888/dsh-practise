import {lessons,pathFor} from "./model.js";

const icons = {
  request:"M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h4",
  model:"M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
  branch:"M5 3v8q0 5 5 5h8M14 12l4 4-4 4M5 11q0-5 6-5h7M15 3l3 3-3 3",
  tools:"M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5",
  lookup:"M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  invoke:"M6 3v18l15-9z",result:"M4 5h16v14H4zM4 13h5l1 3h4l1-3h5",
  settled:"M3 6h18M3 12h11M3 18h7M15 17l2 2 5-6",loop:"M4 10a8 8 0 1 1 1 7M4 4v6h6"
};
const links = [
  ["request","model","M213 57H269"],
  ["model","branch","M351 87V154"],
  ["branch","loop","M270 185H214"],
  ["branch","tools","M351 215V283"],
  ["tools","lookup","M351 344V382"],
  ["lookup","invoke","M351 443V477"],
  ["invoke","result","M270 508H214"],
  ["result","settled","M132 478V345"],
  ["settled","loop","M132 284V216"],
  ["loop","request","M132 155V88"],
  ["loop","exit","M51 185H29Q18 185 18 196V392Q18 403 29 403H33"]
];

export function diagram(id,state) {
  const {path,stop}=pathFor(state);
  const colors=["#cbd1d5","#1b897b","#e17a21"];
  const pins=colors.map((fill,i)=>`<marker id="tip${i}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L5 3L0 6Z" fill="${fill}"/></marker>`).join("");
  const connections=state.refused&&state.call
    ? [...links,["lookup","result","M270 413H237Q230 413 230 420V464Q230 470 224 470H174Q168 470 168 477"]]
    : links;
  const wires=connections.map(([from,to,d])=>{
    const active=path.some((k,i)=>k===from && path[i+1]===to);
    const tone=active?(from===id?2:1):0;
    return `<path d="${d}" fill="none" stroke="${colors[tone]}" stroke-width="${tone===2?3:1.8}" ${!tone?'stroke-dasharray="4 5"':''} marker-end="url(#tip${tone})"/>`;
  }).join("");
  const tag=(x,y,label,on)=>`<rect x="${x-25}" y="${y-11}" rx="5" width="50" height="22" fill="#f8f9f9"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" fill="${on?'#147363':'#8a939d'}">${label}</text>`;
  const boxes=Object.entries(lessons).map(([key,{title,fn,box:[x,y],icon}])=>{
    const sel=key===id, active=path.includes(key), color=sel?"#ac500b":active?"#10786c":"#8793a1";
    return `<g data-node="${key}" role="button" aria-label="${title}" aria-pressed="${sel}" tabindex="0" transform="translate(${x} ${y})">
      ${sel?'<rect x="-4" y="-4" width="170" height="68" rx="15" fill="#fce5c7"/>':""}
      <rect y="2" width="162" height="60" rx="11" fill="#263442" opacity=".045"/>
      <rect class="face" width="162" height="60" rx="11" fill="${sel?'#fff7e8':'#fff'}" stroke="${sel?'#e98a2f':active?'#a2c9c2':'#d9dfe4'}" stroke-width="${sel?2:1.3}"/>
      <rect x="11" y="9" width="24" height="24" rx="6" fill="${sel?'#ffdfaa':active?'#e2f4f0':'#eef1f3'}"/>
      <path d="${icons[icon]}" transform="translate(14 12) scale(.74)" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="43" y="27" fill="${sel?color:active?'#203042':'#727e89'}" font-size="16" font-weight="600">${title}</text>
      <text x="13" y="49" fill="${sel?color:'#647183'}" font-size="13" font-family="monospace">${fn}</text>
    </g>`;
  }).join("");
  return `<svg viewBox="0 0 468 562" xmlns="http://www.w3.org/2000/svg" aria-label="Agent Loop 主要协作关系">
    <defs>${pins}</defs>
    <rect x="255" y="262" width="192" height="293" rx="17" fill="#f0f3f6" stroke="#cfd8df" stroke-dasharray="4 4"/>
    ${wires}${state.refused&&state.call?tag(229,442,"拒绝",true):""}${tag(132,121,"继续",!stop)}${tag(351,249,"有调用",state.call)}
    <text x="242" y="174" font-size="13" text-anchor="middle" fill="${state.call?'#89939d':'#147363'}">无调用</text>
    <rect x="34" y="385" width="84" height="36" rx="18" fill="${stop?'#e1f4ed':'#f3f5f7'}" stroke="${stop?'#1b897b':'#d1d7dc'}"/>
    <text x="76" y="408" text-anchor="middle" font-size="14" fill="${stop?'#176c5f':'#778390'}">结束本轮</text>${boxes}</svg>`;
}
