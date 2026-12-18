from PIL import Image
import sys
im=Image.open(sys.argv[1]).convert('RGB')
W,H=im.size
cx=int(sys.argv[2]); off=int(sys.argv[3])
def band(c):
    rs=bs=n=0
    for y in range(int(H*0.15),int(H*0.85),6):
        for x in range(c-25,c+25,2):
            r,g,b=im.getpixel((x,y)); rs+=r; bs+=b; n+=1
    return bs/n-rs/n
L=band(cx-off); Rv=band(cx+off)
print('左=%.1f 右=%.1f 差=%.2f'%(L,Rv,abs(L-Rv)))
print('SYMMETRIC' if abs(L-Rv)<1.5 else 'ASYMMETRIC')