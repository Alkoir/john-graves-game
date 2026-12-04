const $ = (id) => document.getElementById(id);
const titleScreen = $("titleScreen");
const storyScreen = $("storyScreen");
const dialogue = $("dialogue");
const speaker = $("speaker");
const choices = $("choices");
const continueBtn = $("continueBtn");
const sceneCount = $("sceneCount");
let step = 0;
let selected = null;

const scenes = [
  {speaker:"ЗАПИСЬ ИЗ ПОЛЕВОГО ДНЕВНИКА",text:"Война закончилась шесть месяцев назад. Поезда снова ходят, заводы дымят, правительства подписывают соглашения. Но в Кронбурге всё ещё исчезают военные грузы. А бывшие офицеры — люди, которые слишком много знают, — пропадают один за другим.",next:"Далее"},
  {speaker:"ГЕНРИ ВОСС · СВЯЗНОЙ",text:"— Грейвс. Рад, что ты приехал. Инспектора железной дороги нашли мёртвым три дня назад. Полиции приказали не вмешиваться. Сегодня ночью на старом заводе встретятся трое. Один из них — Отто Крейн. Бывший офицер имперской разведки.",next:"Выслушать задание"},
  {speaker:"ДЖОН ГРЕЙВС",text:"— Что именно он сделал?",next:"Ответить"},
  {speaker:"ГЕНРИ ВОСС · СВЯЗНОЙ",text:"— Пока не знаем. Твоя задача — наблюдать. Если Крейн подтвердит связь с пропавшим грузом, получишь приказ действовать. Не раньше.",next:"К наблюдательному посту"},
  {speaker:"ТОМАС РИД",text:"— Всё такой же разговорчивый, Грейвс. Думал, после войны ты хоть немного изменился.",next:"Осмотреть площадку"},
  {speaker:"ДЖОН ГРЕЙВС",text:"— Ты всё ещё задаёшь слишком много вопросов.",next:"Начать наблюдение"}
];

function showScene(){
  const scene = scenes[step];
  speaker.textContent = scene.speaker;
  dialogue.textContent = scene.text;
  sceneCount.textContent = String(step+1).padStart(2,"0")+" / 06";
  choices.innerHTML = "";
  continueBtn.classList.add("visible");
  continueBtn.innerHTML = scene.next.toUpperCase()+" <span>→</span>";
  $("saveStatus").textContent = "АВТОСОХРАНЕНИЕ";
  localStorage.setItem("deadAngleProgress", String(step));
}
function showObservation(){
  speaker.textContent = "ТОМАС РИД · НАБЛЮДАТЕЛЬНЫЙ ПОСТ";
  dialogue.textContent = "Внизу, среди ржавых конструкций, появляются три фигуры. Крейн — в тёмном пальто. Рядом гражданский с кожаным портфелем и человек в форме Валдории. Восс выходит на связь: «Цель подтверждена. При удобном случае устранить Крейна».";
  sceneCount.textContent = "НАБЛЮДЕНИЕ";
  choices.innerHTML = "";
  const options = [
    ["Продолжить наблюдение. Сначала понять, что происходит.","observe"],
    ["Подготовить винтовку и взять Крейна на прицел.","aim"],
    ["Связаться с Воссом и запросить подтверждение.","call"]
  ];
  options.forEach(([label,value])=>{
    const button=document.createElement("button");
    button.className="choice-btn";button.textContent=label;
    button.addEventListener("click",()=>choose(value));
    choices.appendChild(button);
  });
  continueBtn.classList.remove("visible");
  localStorage.setItem("deadAngleProgress","observation");
}
function choose(value){
  selected=value;
  choices.innerHTML="";
  let line="";
  if(value==="observe") line="Грейвс не отвечает на приказ. Он продолжает наблюдать. Гражданский передаёт Крейну документы, а тот смотрит на часы. Слишком нервно для обычной встречи.";
  if(value==="aim") line="Грейвс кладёт винтовку на опору. Палец остаётся вне спусковой скобы. В оптике Крейн не выглядит человеком, который пришёл торговаться за оружие.";
  if(value==="call") line="В трубке треск. Восс отвечает не сразу: «Я отдал приказ, Грейвс. Не заставляй меня повторять». Связь обрывается.";
  dialogue.textContent=line;
  speaker.textContent="ДЖОН ГРЕЙВС · ВНУТРЕННИЙ МОНОЛОГ";
  const result=document.createElement("p");
  result.className="choice-result";
  result.textContent="Решение принято. Наблюдение продолжается.";
  choices.appendChild(result);
  continueBtn.classList.add("visible");
  continueBtn.innerHTML="ПРОДОЛЖИТЬ НАБЛЮДЕНИЕ <span>→</span>";
  localStorage.setItem("deadAngleChoice",value);
}
function advance(){
  if(step<scenes.length-1){step++;showScene();return;}
  showObservation();
  continueBtn.onclick=()=>finishObservation();
}
function finishObservation(){
  speaker.textContent="НЕИЗВЕСТНЫЙ ГОЛОС · ПОЛЕВОЙ ТЕЛЕФОН";
  dialogue.textContent="— Грейвс? Если слышишь меня, не стреляй. Ты уже однажды выполнил приказ. Не повторяй эту ошибку. Линия замолкает. Томас смотрит на тебя: «Ты знаешь, кто это был?»";
  choices.innerHTML="";
  const b=document.createElement("button");b.className="choice-btn";b.textContent="«Нет». Скрыть свою реакцию.";b.onclick=()=>{
    speaker.textContent="ДЖОН ГРЕЙВС";
    dialogue.textContent="— Нет. Помехи. Грейвс опускает трубку. Он узнал голос. И впервые за долгое время понимает: прошлое не просто догнало его. Оно ждало.";
    choices.innerHTML="";
    const end=document.createElement("p");end.className="choice-result";end.textContent="КОНЕЦ ФРАГМЕНТА · ПРОДОЛЖЕНИЕ СЛЕДУЕТ";
    choices.appendChild(end);
    continueBtn.classList.remove("visible");
    localStorage.setItem("deadAngleProgress","chapter-one-preview-complete");
    $("saveStatus").textContent="ПРОГРЕСС СОХРАНЁН";
  };choices.appendChild(b);
  continueBtn.classList.remove("visible");
}
$("beginBtn").addEventListener("click",()=>{
  titleScreen.classList.remove("active");storyScreen.classList.add("active");
  step=0;showScene();
});
continueBtn.addEventListener("click",advance);
