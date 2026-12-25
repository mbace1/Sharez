export default function cover(g,{W,H,CGA}) {
  const {k,c,m,w}=CGA;
  g.fillStyle=k;g.fillRect(0,0,W,H);
  g.fillStyle=m;
  for(let y=7;y<40;y++){const r=Math.floor(Math.sqrt(Math.max(0,17*17-(y-23)*(y-23))));g.fillRect(119-r,y,2*r+1,1);}
  g.fillStyle=c;g.fillRect(0,38,19,47);g.fillRect(23,26,17,59);g.fillRect(129,48,31,37);g.fillRect(145,32,15,53);
  g.fillStyle=k;for(let y=39;y<85;y+=2)for(let x=0;x<W;x+=2)if((x+y)%4===0)g.fillRect(x,y,1,1);
  g.fillStyle=w;for(let y=68;y<100;y+=5){const x=40-(y-68);g.fillRect(Math.max(0,x),y,110,1);}
  g.fillStyle=m;g.fillRect(29,60,101,17);g.fillStyle=w;g.fillRect(27,56,105,4);
  g.fillStyle=k;for(let x=36;x<125;x+=16)g.fillRect(x,64,10,7);
  g.fillStyle=c;g.fillRect(119,46,16,14);g.fillRect(125,37,5,10);g.fillRect(122,35,11,3);
  g.fillStyle=w;g.fillRect(67,40,9,10);g.fillRect(62,37,20,3);g.fillRect(68,31,8,7);
  g.fillStyle=c;g.fillRect(66,50,12,10);g.fillRect(62,48,5,5);g.fillRect(78,48,9,3);
  g.fillStyle=w;g.fillRect(87,46,8,3);
}
