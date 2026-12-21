// P(at least need successes), before optional substitutions or weapons.
export function odds(pool,need){
 const tail=Array(need+1).fill(0)
 tail[0]=1
 for(let i=0;i<pool;i++)
   for(let n=need;n>0;n--)tail[n]=(2*tail[n]+tail[n-1])/3
 return tail[need]
}
