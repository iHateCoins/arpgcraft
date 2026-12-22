import {attempt} from "./measure.mjs";
import {skillNames} from "../src/characters.ts";
const n=Number(process.argv[2]||30), rates=[];
for(const route of ["safe","elite","fit"]){
 const losses={},wins=[];
 for(const skill of skillNames){
  let win=0;
  for(let seed=1;seed<=n;seed++){
   const {cleared}=attempt(skill,seed+60000,"prepare",undefined,route);
   if(cleared===60)win++;else losses[cleared]=(losses[cleared]??0)+1;
  }
  wins.push(win);
 }
 rates.push(wins.reduce((a,b)=>a+b,0)*100/(n*skillNames.length));
 console.log(route,rates.at(-1).toFixed(2),wins.join(","),JSON.stringify(losses));
}
if(Math.max(...rates)-Math.min(...rates)>15)process.exitCode=1;
