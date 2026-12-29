export default function cover(g){
 function rect(x,y,w,h,c='#55ffff'){g.fillStyle=c;g.fillRect(x,y,w,h)}
 rect(0,0,160,100,'#000000')
 for(let y=0;y<40;y++)for(let x=y%2;x<160;x+=2)rect(x,y,1,1,'#ff55ff')
 rect(31,59,98,28)
 for(let x of [30,69,108]){
 let h=x===69?30:48
 rect(x-2,h-2,26,89-h,'#000000')
 rect(x,h,22,87-h)
 for(let i=0;i<3;i++)rect(x+i*9,h-7,4,8)
 rect(x+9,h+8,4,11,'#000000')
 rect(x+10,h-25,1,22,'#ffffff')
 rect(x+11,h-25,16,8,'#ffffff')
 }
 rect(74,70,12,17,'#000000')
 for(let i=0;i<12;i++)rect(i*15,90+i%3*3,11,2)
}
