// Student frames, self-check and replays share the same original 3D models.
// Baking the views keeps the camera loop free of synchronous GPU readbacks.
// To refresh them, run npm run bake:desk. See rig.ts for geometry and lighting.
const pcs=import.meta.glob<string>('./hardware/pc*.webp',{eager:true,query:'?inline',import:'default'})
export const icons=Array.from({length:5},(_,i)=>
  [0,1,2].map(v=>pcs['./hardware/pc'+i+'-'+v+'.webp'])
)
