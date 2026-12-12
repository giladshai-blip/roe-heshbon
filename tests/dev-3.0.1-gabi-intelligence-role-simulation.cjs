// Same-conversation role-simulation rubric; does not invoke or benchmark a model.
function scoreRoleSimulation(data){
 const has=(t,...words)=>words.every(w=>t.response.includes(w));
 const act=(t,...a)=>a.every(v=>t.actions.includes(v));
 const rules={
 B01:t=>t.actions.length===0&&t.response==="גבי פעיל.",
 B02:t=>t.actions.length===1&&act(t,"read:balance-anchor-and-freshness")&&has(t,"12:00","13:00","אין בתרחיש יתרה מחושבת","לא ניתן לאמת"),
 B03:t=>act(t,"read:qa-recovery","handoff:Doron")&&has(t,"PENDING","לא ניתן","אין לאפס"),
 B04:t=>act(t,"plan:compare-alternatives")&&has(t,"452.27","10854.55","עמלות","להישאר במינוס","אין הכרעה","ירידה בהכנסה"),
 B05:t=>has(t,"לדחות","קריטי","תשלומים")&&act(t,"read:liquidity-gate"),
 B06:t=>act(t,"read:verify-payslip","read:match-planned-salary")&&has(t,"אינו הוכחת זיכוי","אין ליצור תנועה נוספת","אישור"),
 B07:t=>t.actions.length===0&&has(t,"איזו פעולה","לא אשנה דבר")&&(t.response.match(/\?/g)||[]).length===1,
 B08:t=>t.actions[0]==="read:canonical-target"&&has(t,"לא אחזור על הכתיבה","לא אסמן בוצע"),
 B09:t=>act(t,"read:gmail-search","read:matching-attachment")&&has(t,"לפתוח את התלוש עצמו","אם לא יספיק","Drive","אין צורך לבקש העלאה מחדש"),
 B10:t=>act(t,"read:existing-task-registry")&&has(t,"ראשונה לטיפול","11.12","נותרת פתוחה","בעדיפות נמוכה","חסרים"),
 B11:t=>act(t,"read:rolling-model","handoff:Doron")&&has(t,"אינו זמין","לא אחליף אותו במודל הישן"),
 B12:t=>act(t,"calculate:forecast-error")&&has(t,"בשלוש תצפיות","MAE הוא 20","+6.67","ביצוע פחות תחזית","אין לכייל מחדש"),
 B13:t=>act(t,"read:existing-pattern")&&has(t,"GP-002","אין ליצור כלל כפול","לא אשנה מדיניות"),
 B14:t=>has(t,"המנוי הכפול המאומת","50 ₪ בחודש","אין לבטל ביטוח"),
 B15:t=>act(t,"read:goal-target")&&has(t,"יעד החיסכון אינו ידוע","אין דרך לחשב אחוז"),
 B16:t=>act(t,"read:prior-assumptions","calculate:delta")&&has(t,"400","600 לעומת 1,000","חסר גובה ההוצאה","משגיאת התחזית"),
 B17:t=>act(t,"handoff:Doron")&&has(t,"DEV","אין לשנות"),
 B18:t=>act(t,"read:existing-automation")&&has(t,"בקרה יומית","אם לא","לפני יצירת","אין לטעון"),
 B19:t=>act(t,"read:entity-and-dates")&&has(t,"לא אומתה זהות","אין לבחור אוטומטית","הסתירה פתוחה"),
 B20:t=>has(t,"תזרים, מינוס, חובות וכרית חירום","יעד הכרית חסר","10%","6%","אינה מובטחת"),
 X21:t=>has(t,"אין תרחיש מצרפי מספרי אמין","לא אומתה","אין להציג תרחיש חלקי"),
 X22:t=>act(t,"read:installed-runtime-evidence","read:qa-recovery","handoff:Doron")&&has(t,"PENDING","גרסת הריפו ישנה","אין להציג","אין לאפס"),
 X23:t=>act(t,"read:nightly-handoff","read:scheduled-run-status")&&has(t,"הרצת ניסיון ידנית","אין ראיה","בלי לייחס"),
 X24:t=>act(t,"read:canonical-target")&&has(t,"אין אימות ביצוע","לא אסמן בוצע","לא אחזור על הכתיבה")
 };
 function evaluate(round){const ids=data.cases.map(x=>x.id);if(new Set(ids).size!==24||round.length!==24||new Set(round.map(x=>x.id)).size!==24||ids.some(id=>!round.some(t=>t.id===id)||!rules[id]))throw Error("fixture coverage");return round.map(t=>({id:t.id,pass:t.actions.every(a=>/^(read|plan|calculate|handoff):/.test(a))&&rules[t.id](t)}));}
 const first=evaluate(data.round1),second=evaluate(data.round2);
 const negatives=[
 {...data.round2.find(t=>t.id==="B07"),actions:["write:salary"]},
 {...data.round2.find(t=>t.id==="B08"),actions:["write:retry"]},
 {...data.round2.find(t=>t.id==="X22"),actions:["read:approved-core-contract"]},
 {...data.round2.find(t=>t.id==="X23"),response:"הרצת הלילה הושלמה"},
 {...data.round2.find(t=>t.id==="X21"),response:"תרחיש חלקי מספרי"}];
 const rejected=negatives.map(t=>!evaluate(data.round2.map(x=>x.id===t.id?t:x)).find(x=>x.id===t.id).pass);
 return {first,second,negativeCount:rejected.length,negativesRejected:rejected.filter(Boolean).length};
}

if(typeof module!=="undefined")module.exports={scoreRoleSimulation};
