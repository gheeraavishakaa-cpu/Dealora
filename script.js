(function(){
var t="Discover More. Save More.",h="";
for(var i=0;i<8;i++)h+="<span>"+t+"<i>✦</i></span>";
document.querySelectorAll(".track").forEach(function(el){el.innerHTML=h+h});
document.querySelectorAll(".card,.pcard").forEach(function(c){
c.addEventListener("mousemove",function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform="rotateY("+x*16+"deg) rotateX("+-y*16+"deg) translateZ(14px)"});
c.addEventListener("mouseleave",function(){c.style.transform=""});
});
var ov=document.getElementById("ov"),mode="in",$=function(i){return document.getElementById(i)};
function setMode(m){mode=m;$("nm").style.display=m=="up"?"block":"none";$("mt").textContent=m=="up"?"Create your account":"Welcome back";$("go").textContent=m=="up"?"Sign up":"Sign in";$("ti").className=m=="in"?"on":"";$("tu").className=m=="up"?"on":"";$("pw").autocomplete=m=="up"?"new-password":"current-password";$("msg").textContent="";$("msg").className="msg"}
function openM(m){setMode(m);ov.hidden=false;setTimeout(function(){$(m=="up"?"fn":"em").focus()},50)}
function closeM(){ov.hidden=true}
document.querySelectorAll("[data-open]").forEach(function(b){b.addEventListener("click",function(){openM(b.dataset.open)})});
$("x").onclick=closeM;ov.addEventListener("click",function(e){if(e.target==ov)closeM()});document.addEventListener("keydown",function(e){if(e.key=="Escape")closeM()});
$("fm").addEventListener("submit",function(e){e.preventDefault();var m=$("msg"),em=$("em").value.trim(),pw=$("pw").value;m.className="msg";
if(mode=="up"&&!$("fn").value.trim()){m.textContent="Enter your name.";return}
if(!/^\S+@\S+\.\S+$/.test(em)){m.textContent="Enter a valid email address.";return}
if(pw.length<8){m.textContent="Password must be at least 8 characters.";return}
m.className="msg ok";m.textContent=mode=="up"?"Looks good! This is a preview, so no account was created.":"Looks good! This is a preview, so no sign-in happened."});
document.querySelectorAll(".arch").forEach(function(a){
a.addEventListener("mousemove",function(e){var r=a.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;a.style.transform="translateY(-10px) rotateY("+x*22+"deg) rotateX("+-y*18+"deg)"});
a.addEventListener("mouseleave",function(){a.style.transform=""});
});
var hr=document.querySelector(".hero2"),px=hr.querySelectorAll(".bg,.chip");
hr.addEventListener("mousemove",function(e){var r=hr.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;px.forEach(function(c,i){var d=i==0?-14:i*16;c.style.translate=x*d+"px "+y*d+"px"})});

// 3D Tilt for Brand Cards
document.querySelectorAll(".brand-card").forEach(function(c){
    c.addEventListener("mousemove",function(e){
        var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        c.style.transform="perspective(1100px) rotateY("+x*18+"deg) rotateX("+-y*16+"deg) translateY(-8px) scale(1.02)";
    });
    c.addEventListener("mouseleave",function(){
        c.style.transform="";
    });
});

// Category Filter Tabs for Brand Showcase
var fBtns=document.querySelectorAll(".bfilter-btn"),bCards=document.querySelectorAll(".brand-card");
fBtns.forEach(function(b){
    b.addEventListener("click",function(){
        fBtns.forEach(function(btn){btn.classList.remove("active");btn.setAttribute("aria-selected","false")});
        b.classList.add("active");
        b.setAttribute("aria-selected","true");
        var filter=b.dataset.filter;
        bCards.forEach(function(card){
            var cat=card.dataset.category||"";
            if(filter==="all"||cat.indexOf(filter)!==-1){
                card.classList.remove("bhidden");
            }else{
                card.classList.add("bhidden");
            }
        });
    });
});
})();
