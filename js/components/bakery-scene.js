export function bakeryScene() {
  return `<div class="bakery-scene" role="img" aria-label="溫暖的像素蛋糕店：草莓粉遮陽棚、三款蛋糕的展示櫃、櫃檯後的店長、木桌椅、綠色植物，以及趴著休息的小貓。"><div class="scene-world">
    <div class="annex-view" aria-hidden="true"><i></i><b></b></div><div class="wall-trim"></div><div class="shop-floor"></div>
    <div class="shop-sign"><span>PIXEL CAKE</span></div><span class="wall-spark">✦</span><span class="wall-spark second">✧</span><div class="awning"></div>
    <div class="shop-window"><i class="window-cloud"></i><i class="window-hill"></i><i class="window-curtain"></i></div>
    <div class="shelf"><i class="shelf-jar"></i><i class="shelf-jar pink"></i><i class="shelf-jar green"></i><i class="shelf-book"></i><i class="shelf-pot"></i></div>
    <div class="shop-door"><span class="door-tag">HELLO</span></div><div class="door-mat"></div>
    <div class="floor-plant"><i class="plant-leaves"></i><i class="plant-pot"></i></div><div class="floor-plant right"><i class="plant-leaves"></i><i class="plant-pot"></i></div>
    <div class="display-case"><div class="case-glass"><i class="cake-art"></i><i class="cake-art chocolate"></i><i class="cake-art matcha"></i><i class="cake-label"></i></div><div class="case-base"></div></div>
    <div class="baker"><i class="baker-hair"></i><i class="baker-face"></i><i class="baker-hat"></i><i class="baker-body"></i><span class="happy-bubble">♥</span></div>
    <div class="counter"><i class="register"></i><i class="counter-flower" aria-hidden="true"></i></div><div class="chair"></div><div class="chair other"></div><div class="cafe-table"><i class="table-vase"></i></div>
    <div class="decor-pendant" aria-hidden="true"><i></i></div><div class="scene-oven" aria-hidden="true"><i></i><b></b></div><div class="cat"><i class="cat-tail"></i></div><div class="welcome-rug"><span>SWEET HOME</span></div><i class="floor-spark"></i>
  </div></div>`;
}

export function mountBakeryScene(container) {
  const scene = container.querySelector('.bakery-scene');
  const world = scene.querySelector('.scene-world');
  const resize = () => { world.style.transform = `scale(${scene.clientWidth / 640})`; };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(scene);
  return () => observer.disconnect();
}
