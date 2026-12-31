from PIL import Image; import numpy as np, os
D='n/o/';O='n/pub/'
a=lambda n:np.asarray(Image.open(D+n+'.png'))[...,3]
sz=Image.open(D+'mg.png').size
m1=np.stack([a('mg'),a('mb'),np.maximum(a('mp1'),a('mp2'))],2); Image.fromarray(m1).save(O+'m1.webp',lossless=True)
W,H=sz; X=(np.arange(W)+.5)/W*380-190; h=427-(np.arange(H)+.5)/H*440
inf=[(0,14.9),(30,16.4),(60,20.9),(90,30),(110,36),(125,41.7),(134,50),(138.2,62)]; sup=[(140.9,362),(137,372),(125,383.6),(110,389.8),(90,396.8),(60,404.4),(30,408.9),(0,410.4)]
rin=np.where(h<62,np.interp(h,[q[1] for q in inf],[q[0] for q in inf],left=0),np.where(h>362,np.interp(h,[q[1] for q in sup],[q[0] for q in sup],right=0),139))
lim=rin*.8910-1; XX=X[None,:]; L=lim[:,None]; dentro=(XX>-L)&(XX<L*(.9511/.8910)*0+L)
hh=h[:,None]; dentro|=(XX<0)&(XX>-140)&(hh>237)&(hh<293)
i=a('mi')*dentro; m2=np.stack([a('mo'),a('mt'),i.astype('uint8')],2); Image.fromarray(m2).save(O+'m2.webp',lossless=True)
for n in 'fundo giro barra p1a p1b p2a p2b b1cabeca b1haste b2cabeca b2haste'.split():
    if os.path.exists(D+n+'.png'): im=Image.open(D+n+'.png'); im.save(O+n+'.webp',quality=90 if n!='fundo' else 88,method=5); print(n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB')
