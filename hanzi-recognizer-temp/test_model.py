from PIL import Image, ImageDraw
import base64, io, urllib.request, json

img = Image.new('RGB', (500,500), (255,255,255))
draw = ImageDraw.Draw(img)
draw.line([(100,250),(400,250)], fill=0, width=20)

buf = io.BytesIO()
img.save(buf, format='PNG')
b64 = base64.b64encode(buf.getvalue()).decode()

data = json.dumps({'image': 'data:image/png;base64,' + b64}).encode()
req  = urllib.request.Request('http://localhost:5001/recognize',
    data=data, headers={'Content-Type':'application/json'})
resp = json.loads(urllib.request.urlopen(req).read())
for p in resp['predictions'][:5]:
    print(f"{p['character']}  {p['confidence']*100:.2f}%")
