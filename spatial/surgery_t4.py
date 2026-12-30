"""Representative six-room perioperative suite on Torre IV, piso 5."""
from math import pi

from spatial.service_studio import Studio
from spatial.support_studios import sign
from spatial.surgery_studio import theatre


def review(kit):
    s=Studio(kit,'bloque-quirurgico-t4',24.15,30.35,(.075,.34,.36))
    f,c,r=s.fx,s.fitout,s.root
    s.wall((0,0),(24.15,0),(.74,3.1,'window'))
    s.wall((0,0),(0,30.35),(15.03,2.16,'sliding'))
    s.wall((24.15,0),(24.15,30.35),hide=True)
    s.wall((0,30.35),(24.15,30.35),(20.71,1.98,'sliding'),hide=True)
    north=(5.30,14.51)
    south=(17.61,26.82)
    width=7.18
    bank_end=width*3
    for row,(top,bottom) in enumerate((north,south)):
        corridor=bottom if row==0 else top
        technical=top if row==0 else bottom
        for i in range(3):
            left=i*width
            right=left+width
            centre=(left+right)/2
            number=3+i+row*3
            if i:
                s.wall((left,top),(left,bottom))
            s.wall((left,corridor),(right,corridor),(2.45,2.3,'sliding'),
                   sign=f'QUIRÓFANO {number:02}')
            s.wall((left,technical),(right,technical),hide=row==1)
            s.surface(f'Sala {number:02}',left+.1,top+.1,right-.1,bottom-.1)
            # The head is always toward the corresponding outer wall.
            theatre(s,f'qx-demo-{number}',centre,(top+bottom)/2,0 if row==0 else pi)
            sign(s,f'QX {number:02}',centre,corridor+(-1.0 if row==0 else 1.0),.33)
        s.wall((bank_end,top),(bank_end,bottom))
    s.wall((bank_end,0),(bank_end,north[0]),(1.26,2.18,'sliding'),sign='RECUPERACIÓN')
    s.surface('Recuperación inmediata',.13,.13,21.43,5.20)
    # The seating is at the foot of the monitored row and clear of the lateral approach.
    s.desk(19.78,4.56,2.20,1,pi)
    for x in (1.28,3.53,5.78,8.03,10.28,12.53,14.78,17.03,19.28):
        p=s.group('Puesto monitorizado de recuperación',x,1.91)
        f.stretcher(p,c,'observation')
        f.monitor_cart(p,c,.91,.85)
        f.iv(p,c,-.86,.73,True)
    for x in (2.40,4.65,6.90,9.15,11.40,13.65,15.90,18.15):
        f.curtain(r,c,x,-3.11,2.36)
    for v,row in [(14.09,0),(18.05,1)]:
        for x in (6.52,13.71,20.64):
            # Scrub recesses at the side of the doors. They are mounted inside the respective room.
            f.sink(s.group('Lavado quirúrgico',x,v,pi if row==0 else 0),c,0,0)
    s.surface('Eje asistencial',.17,15.43,23.92,15.52,s.accent)
    s.desk(3.02,28.52,3.52,2,pi)
    for left,right,label in [(6.02,10.62,'PREPARACIÓN'),(10.62,14.61,'RESERVA ESTÉRIL'),
                             (14.61,18.47,'RETORNO DE MATERIAL'),(18.47,21.54,'VESTUARIO')]:
        s.wall((left,26.82),(left,29.37))
        s.wall((left,29.37),(right,29.37),(max(.17,(right-left-1.37)/2),1.37,'sliding'),hide=True)
        sign(s,label,(left+right)/2,29.53,.19)
    s.wall((21.54,26.82),(21.54,29.37),(.50,1.51,'sliding'))
    f.stretcher(s.group('Camilla de transferencia preoperatoria',7.63,28.08,pi/2),c,'observation')
    s.shelf(11.11,28.04,1.87,pi/2)
    s.shelf(14.09,28.04,1.87,-pi/2)
    f.sink(s.group('Higiene en zona de retorno',17.93,27.27,-pi/2),c,0,0)
    s.bench(16.62,27.10,2.0)
    s.shelf(19.04,28.0,1.91,pi/2)
    sign(s,'RECUPERACIÓN POSTANESTÉSICA',6.93,4.33)
    sign(s,'ACCESO CONTROLADO',3.06,16.30)
    sign(s,'GALERÍA DE QUIRÓFANOS',15.19,16.30)
    s.render('.runtime/surgery_t4-studio')
