# RGBA frames from assembly_render.py -> the section's navy, with a soft light
# behind the model that dies before the edges.
#   python composite.py film|end <work folder with f/ and end-<stone>/>
# then ffmpeg: crf 24 -g 4 -bf 0 (scrub), crf 23 (desktop), 768 px wide crf 25 (mobile), all bt709
import sys,glob,os,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
S=sys.argv[2].rstrip('/')+'/'
rng=np.random.default_rng(3)
def comp(src,dst,f,w,h):
    im=Image.open(src).convert('RGBA').resize((w,h),Image.LANCZOS); a=np.asarray(im,float); y,x=np.mgrid[0:h,0:w]
    d=np.hypot((x/w-.5)/.5,(y/h-.53)/.47); g=np.clip(1-d,0,1)**2*(3-2*np.clip(1-d,0,1))
    on=np.clip((f-80)/16,0,1); on=on*on*(3-2*on)
    bg=np.array([15,23,42.])+g[...,None]*(np.array([22,34,62.])*(1-on)+np.array([74,56,40.])*on)
    al=a[...,3:]/255; o=a[...,:3]*al+bg*(1-al)
    o+=np.where(al<1,rng.normal(0,.7,(h,w,1)),0)*(g[...,None]>0)
    Image.fromarray(np.clip(o+.5,0,255).astype('uint8')).save(dst,**({'quality':84,'method':6} if dst.endswith('webp') else {'compress_level':1}))
if __name__=='__main__':
    if sys.argv[1]=='film':
        os.makedirs(S+'c',exist_ok=True)
        with ThreadPoolExecutor(6) as e: list(e.map(lambda f: comp(f'{S}f/{f:03d}.png',f'{S}c/{f:03d}.png',f,1280,1120),range(108)))
    else:
        os.makedirs('public/images/kitchen-design/build',exist_ok=True)
        for t in ['calacatta-gold','taj-mahal','black-galaxy','macaubas-blue']: comp(f'{S}end-{t}/107.png',f'public/images/kitchen-design/build/{t}.webp',107,1600,1400)
