# raster.ps1 <chars.txt utf8> <out.bin> <font> <px> <baselineY> <italic 0/1>  -> per char: u16 code, u16 advance, 1024 bytes coverage (32x32)
param($In,$Out,$Font,[single]$Px,[single]$Base,[int]$Bold=1,[single]$Sx=1)
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;using System.IO;using System.Drawing;using System.Drawing.Text;using System.Drawing.Drawing2D;using System.Drawing.Imaging;using System.Runtime.InteropServices;
public static class R{public static void Go(string i,string o,string f,float px,float bl,int bold,float sx){
 string s=File.ReadAllText(i,System.Text.Encoding.UTF8);FontStyle st=bold==1?FontStyle.Bold:FontStyle.Regular;
 var ff=new FontFamily(f);float asc=ff.GetCellAscent(st)*px/ff.GetEmHeight(st);const int K=8;
 using(var w=new BinaryWriter(File.Create(o)))using(var bmp=new Bitmap(32*K,32*K,PixelFormat.Format32bppArgb))using(var g=Graphics.FromImage(bmp))using(var fnt=new Font(ff,px*K,st,GraphicsUnit.Pixel)){
  g.SmoothingMode=SmoothingMode.None;g.TextRenderingHint=TextRenderingHint.SingleBitPerPixel;var sf=new StringFormat(StringFormat.GenericTypographic);sf.FormatFlags|=StringFormatFlags.MeasureTrailingSpaces;
  foreach(char c in s){g.ResetTransform();g.Clear(Color.Black);string t=c.ToString();float a=g.MeasureString(t,fnt,1000,sf).Width/K*sx;g.ScaleTransform(sx,1f);g.DrawString(t,fnt,Brushes.White,1f*K/sx,(bl-asc)*K,sf);
   var d=bmp.LockBits(new Rectangle(0,0,32*K,32*K),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);var b=new byte[d.Stride*d.Height];Marshal.Copy(d.Scan0,b,0,b.Length);bmp.UnlockBits(d);
   w.Write((ushort)c);w.Write((ushort)Math.Round(a*16));
   for(int y=0;y<32;y++)for(int x=0;x<32;x++){int n=0;for(int v=0;v<K;v++)for(int u=0;u<K;u++)if(b[(y*K+v)*d.Stride+(x*K+u)*4]>127)n++;w.Write((byte)(n*255/(K*K)));}
  }}}}
'@
[R]::Go($In,$Out,$Font,$Px,$Base,$Bold,$Sx)
