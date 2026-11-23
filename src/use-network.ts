import {useEffect,useState} from 'react';
import * as Network from 'expo-network';

type Listener=()=>void;
let online=true,tick=0,started=false;
const listeners=new Set<Listener>();
const reachable=(state:{isConnected?:boolean|null;isInternetReachable?:boolean|null})=>state.isConnected!==false&&state.isInternetReachable!==false;
function start(){
 if(started)return;started=true;
 void Network.getNetworkStateAsync().then(state=>{online=reachable(state);}).catch(()=>{});
 Network.addNetworkStateListener(state=>{const next=reachable(state);if(next&&!online)tick++;online=next;listeners.forEach(listener=>listener());});
}
/** Shared connectivity signal. reconnectTick increments only when the network is restored after being offline. */
export function useNetwork(){
 const [,force]=useState(0);
 useEffect(()=>{start();const listener=()=>force(value=>value+1);listeners.add(listener);return()=>{listeners.delete(listener);};},[]);
 return {online,reconnectTick:tick};
}