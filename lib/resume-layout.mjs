const sectionHeading = /^(?:个人信息|基本(?:信息|资料)|联系方式|职业技能|专业技能|技能|语言能力|教育(?:经历|背景)|工作(?:经历|经验)|项目(?:经历|经验)|求职意向|自我评价|证书|(?:professional )?summary|(?:work|employment) (?:experience|history)|experience|education|(?:technical )?skills|personal information|contact(?: information)?|projects|certifications|languages|objective)\s*[:：]?$/i;

function physicalRows(boxes) {
  const rows=[];
  for (const box of boxes.filter(item=>item.text?.trim() && Number.isFinite(item.x) && Number.isFinite(item.y))
    .sort((a,b)=>a.y-b.y || a.x-b.x)) {
    let row=rows.at(-1);
    if (!row || Math.abs(box.y-row.y)>Math.max(2,Math.min(box.h,row.h)*.4)) {
      row={y:box.y,h:box.h,boxes:[]};
      rows.push(row);
    }
    row.boxes.push(box);
  }
  for (const row of rows) row.boxes.sort((a,b)=>a.x-b.x);
  return rows;
}

function rowText(boxes) {
  let text='', previous;
  for (const box of boxes) {
    const value=box.text.trim();
    if (previous) {
      const gap=box.x-(previous.x+previous.w);
      const height=Math.min(box.h,previous.h);
      if (gap>Math.max(12,height*1.4)) text+='\t';
      else if (gap>Math.max(1,height*.08) && !(/\p{Script=Han}$/u.test(text) && /^\p{Script=Han}/u.test(value))) text+=' ';
    }
    text+=value;
    previous=box;
  }
  return text;
}

export function resumeReadingOrder(boxes,width) {
  const rows=physicalRows(boxes);
  if (!width || rows.length<4) return rows.map(row=>rowText(row.boxes)).join('\n');
  let preferred;
  for (const fraction of [.3,.35,.4,.45,.5,.55,.6,.65,.7]) {
    const cut=width*fraction;
    let leftCount=0, rightCount=0, paired=0, leftHeading=false, rightHeading=false;
    const gutter=Math.max(6,width*.012);
    const bands=rows.map(row=>{
      if (row.boxes.some(box=>box.x<cut+gutter && box.x+box.w>cut-gutter)) return {full:rowText(row.boxes)};
      const left=rowText(row.boxes.filter(box=>box.x<cut));
      const right=rowText(row.boxes.filter(box=>box.x>=cut));
      if (left) leftCount++;
      if (right) rightCount++;
      if (left && right) paired++;
      leftHeading ||= sectionHeading.test(left);
      rightHeading ||= sectionHeading.test(right);
      return {left,right};
    });
    if (leftHeading && rightHeading && leftCount>=3 && rightCount>=3 && paired>=2 && (!preferred || paired>preferred.paired)) {
      preferred={bands,paired};
    }
  }
  if (!preferred) return rows.map(row=>rowText(row.boxes)).join('\n');
  const output=[], left=[], right=[];
  for (const row of preferred.bands) {
    if (row.full) {
      output.push(...left.splice(0),...right.splice(0),row.full);
    } else {
      if (row.left) left.push(row.left);
      if (row.right) right.push(row.right);
    }
  }
  return [...output,...left,...right].join('\n');
}
