// Minimal uncompressed ZIP for a single-sheet OOXML workbook.
const encode=s=>new TextEncoder().encode(s);
function zip(files){
  const parts=[],directory=[];
  let offset=0;
  const le=(...values)=>new Uint8Array(values.flatMap(n=>[n&255,n>>>8&255]));
  const long=n=>le(n,n>>>16);
  for(const [key,value] of Object.entries(files)){
    const name=encode(key),data=encode(value);
    let crc=-1;
    for(const byte of data){
      crc^=byte;
      for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    const meta=[le(20,0,0,0,33),long(~crc),long(data.length),long(data.length),le(name.length,0)];
    parts.push(long(0x04034b50),...meta,name,data);
    directory.push(long(0x02014b50),le(20),...meta,le(0,0,0,0,0),long(offset),name);
    offset+=30+name.length+data.length;
  }
  const count=Object.keys(files).length,size=directory.reduce((n,a)=>n+a.length,0);
  return new Blob([...parts,...directory,long(0x06054b50),le(0,0,count,count),long(size),long(offset),le(0)]);
}
export function workbook(rows){
  const ns='http://schemas.openxmlformats.org/',sheet=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships';
  const link=(type,path)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${path}"/></Relationships>`;
  const escape=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const xml=rows.map(row=>'<row>'+row.map(v=>Number.isFinite(v)?`<c><v>${v}</v></c>`:`<c t="inlineStr"><is><t>${escape(v)}</t></is></c>`).join('')+'</row>').join('');
  return zip({
    '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels':link('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Escale" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${sheet}"><cols><col min="1" max="${rows[0].length}" width="22" customWidth="1"/></cols><sheetData>${xml}</sheetData></worksheet>`
  });
}
