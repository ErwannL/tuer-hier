import * as THREE from 'three';
const r=new THREE.WebGLRenderer({preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);document.body.append(r.domElement);
const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,100);c.position.set(2,2,3);c.lookAt(0,0,0);s.add(new THREE.HemisphereLight(0xffffff,0x334455,3),new THREE.Mesh(new THREE.TorusKnotGeometry(),new THREE.MeshStandardMaterial({color:0xff5522})));
window.ready=Promise.resolve();window.shot=async()=>{r.render(s,c);return r.info.render.triangles};
