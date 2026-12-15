(function(){
var t="Discover More. Save More.",h="";
for(var i=0;i<8;i++)h+="<span>"+t+"<i>✦</i></span>";
document.querySelectorAll(".track").forEach(function(el){el.innerHTML=h+h});

function bindTilt(c){
    if(c.dataset.tiltBound)return;
    c.dataset.tiltBound="1";
    c.addEventListener("mousemove",function(e){
        var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        c.style.transform="rotateY("+x*16+"deg) rotateX("+-y*16+"deg) translateZ(14px)";
    });
    c.addEventListener("mouseleave",function(){c.style.transform=""});
}
document.querySelectorAll(".card,.pcard").forEach(bindTilt);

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

function escHtml(v){
    return String(v||"").replace(/[&<>"']/g,function(ch){
        return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch];
    });
}
function formatRs(n){
    return "Rs. "+Number(n||0).toLocaleString("en-PK");
}

var liveDealsContext={updatedLabel:"",deals:[]};
function collectFallbackDealsFromDom(){
    var items=[];
    document.querySelectorAll("#deals-grid .pcard").forEach(function(card){
        var brand=(card.dataset.brand||"").trim();
        var cat=(card.dataset.category||"").trim();
        var titleEl=card.querySelector("h3");
        var linkEl=card.querySelector("a.pbtn");
        var origEl=card.querySelector(".pr s");
        var saleEl=card.querySelector(".pr b");
        var offEl=card.querySelector(".off");
        var parseNum=function(el){return el?Number(el.textContent.replace(/[^\d]/g,""))||0:0};
        items.push({
            brand:brand,
            category:cat,
            title:titleEl?titleEl.textContent.trim():"",
            original_price:parseNum(origEl),
            sale_price:parseNum(saleEl),
            discount_percent:parseNum(offEl),
            url:linkEl?linkEl.href:""
        });
    });
    return items;
}
liveDealsContext.deals=collectFallbackDealsFromDom();

function initDealFilters(preferredCat){
    var filterBar=document.getElementById("deal-filters");
    var grid=document.getElementById("deals-grid");
    if(!filterBar||!grid)return;
    var cards=Array.prototype.slice.call(grid.querySelectorAll(".pcard"));
    var cats=[];
    cards.forEach(function(c){
        var cat=(c.dataset.category||"").trim();
        if(cat&&cats.indexOf(cat)===-1)cats.push(cat);
    });
    var html='<button class="dfilter active" data-deal-filter="all" role="tab" aria-selected="true">All Verified Deals</button>';
    cats.forEach(function(cat){
        html+='<button class="dfilter" data-deal-filter="'+escHtml(cat)+'" role="tab" aria-selected="false">'+escHtml(cat)+'</button>';
    });
    filterBar.innerHTML=html;

    function applyFilter(target){
        var activeTarget=target;
        var hasMatch=target==="all"||cards.some(function(c){return (c.dataset.category||"")===target});
        if(!hasMatch)activeTarget="all";
        filterBar.querySelectorAll(".dfilter").forEach(function(btn){
            var on=btn.dataset.dealFilter===activeTarget;
            btn.classList.toggle("active",on);
            btn.setAttribute("aria-selected",on?"true":"false");
        });
        cards.forEach(function(c){
            var show=activeTarget==="all"||(c.dataset.category||"")===activeTarget;
            c.classList.toggle("dhidden",!show);
        });
    }

    filterBar.querySelectorAll(".dfilter").forEach(function(btn){
        btn.addEventListener("click",function(){applyFilter(btn.dataset.dealFilter)});
    });
    if(preferredCat)applyFilter(preferredCat);
    window.__dealoraApplyDealFilter=applyFilter;
}

function loadLiveDeals(){
    if(location.protocol==="file:"){
        initDealFilters();
        return;
    }
    fetch("data/deals.json?v="+Math.floor(Date.now()/300000))
        .then(function(r){return r.ok?r.json():null})
        .then(function(payload){
            if(!payload||!Array.isArray(payload.deals)||!payload.deals.length){
                initDealFilters();
                return;
            }
            liveDealsContext.updatedLabel=payload.updated_label||"";
            liveDealsContext.deals=payload.deals;
            var grid=document.getElementById("deals-grid");
            var sub=document.getElementById("deals-sub");
            if(sub&&payload.updated_label){
                sub.textContent="AI-researched & live-verified sale items from Pakistani brands. Last verified "+payload.updated_label+" — check the brand site before buying.";
            }
            if(grid){
                grid.innerHTML=payload.deals.map(function(d){
                    var brand=escHtml(d.brand);
                    var cat=escHtml(d.category);
                    var title=escHtml(d.title);
                    var img=escHtml(d.image_url);
                    var url=escHtml(d.url);
                    var tip=escHtml(d.verification_reason||"Verified against official brand store");
                    return '<article class="pcard" data-category="'+cat+'" data-brand="'+brand+'">'
                        +'<div class="ph"><img src="'+img+'" alt="'+title+' from '+brand+'" loading="lazy">'
                        +'<span class="off">'+Number(d.discount_percent)+'% OFF</span>'
                        +'<span class="vbadge" title="'+tip+'">✓ Verified</span></div>'
                        +'<div class="pb"><small>'+brand+' · '+cat+'</small>'
                        +'<h3>'+title+'</h3>'
                        +'<p class="pr"><s>'+formatRs(d.original_price)+'</s><b>'+formatRs(d.sale_price)+'</b></p>'
                        +'<a class="pbtn" href="'+url+'" target="_blank" rel="noopener noreferrer">View on '+brand+'</a>'
                        +'</div></article>';
                }).join("");
                grid.querySelectorAll(".pcard").forEach(bindTilt);
            }
            initDealFilters();
        })
        .catch(function(){initDealFilters()});
}
loadLiveDeals();

document.querySelectorAll(".arch").forEach(function(a){
    a.addEventListener("mousemove",function(e){var r=a.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;a.style.transform="translateY(-10px) rotateY("+x*22+"deg) rotateX("+-y*18+"deg)"});
    a.addEventListener("mouseleave",function(){a.style.transform=""});
    a.addEventListener("click",function(){
        var h3=a.querySelector("h3");
        if(h3&&window.__dealoraApplyDealFilter){
            window.__dealoraApplyDealFilter(h3.textContent.trim());
        }
        var dealsEl=document.getElementById("deals");
        if(dealsEl)dealsEl.scrollIntoView({behavior:"smooth"});
    });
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

// Dealora AI Chatbot Widget (calls Cloudflare Worker proxy ONLY — never holds any API key)
(function initDealoraChat(){
    // Replace YOUR_SUBDOMAIN with your deployed Cloudflare Worker URL
    var CHAT_PROXY_URL=window.DEALORA_CHAT_PROXY_URL||"https://dealora-gemini-proxy.YOUR_SUBDOMAIN.workers.dev";
    var fab=$("chat-fab"),panel=$("chat-panel"),closeBtn=$("chat-close"),
        msgBox=$("chat-messages"),form=$("chat-form"),input=$("chat-input"),
        sendBtn=$("chat-send"),chips=$("chat-chips");
    if(!fab||!panel||!msgBox||!form||!input)return;

    var chatHistory=[];
    var isSending=false;

    // 3D tilt on floating button
    fab.addEventListener("mousemove",function(e){
        var r=fab.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        fab.style.transform="perspective(700px) rotateY("+x*22+"deg) rotateX("+-y*18+"deg) translateY(-3px) scale(1.04)";
    });
    fab.addEventListener("mouseleave",function(){fab.style.transform=""});

    function toggleChat(open){
        var show=typeof open==="boolean"?open:panel.hidden;
        panel.hidden=!show;
        fab.setAttribute("aria-expanded",show?"true":"false");
        if(show)setTimeout(function(){input.focus()},60);
    }
    fab.addEventListener("click",function(){toggleChat()});
    closeBtn.addEventListener("click",function(){toggleChat(false)});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)toggleChat(false)});

    function formatReplyHtml(text){
        var safe=escHtml(text).replace(/\n/g,"<br>");
        return safe.replace(/(https:\/\/[^\s<]+)/g,function(url){
            return '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+url+'</a>';
        });
    }

    function appendMessage(role,text){
        var div=document.createElement("div");
        div.className="cmsg "+(role==="user"?"user":"bot");
        div.innerHTML="<p>"+(role==="user"?escHtml(text):formatReplyHtml(text))+"</p>";
        msgBox.appendChild(div);
        msgBox.scrollTop=msgBox.scrollHeight;
        return div;
    }

    function showTyping(){
        var el=document.createElement("div");
        el.className="cmsg bot typing";
        el.innerHTML="<span></span><span></span><span></span>";
        msgBox.appendChild(el);
        msgBox.scrollTop=msgBox.scrollHeight;
        return el;
    }

    function sendMessage(rawText){
        var text=(rawText||"").trim();
        if(!text||isSending)return;

        appendMessage("user",text);
        input.value="";

        if(CHAT_PROXY_URL.indexOf("YOUR_SUBDOMAIN")!==-1){
            appendMessage("bot","Dealora AI proxy is not connected yet. Deploy cloudflare-worker/ and set CHAT_PROXY_URL in script.js to enable live Gemini 3 replies. Need help? Reach us at https://github.com/gheeraavishakaa-cpu/Dealora/issues");
            return;
        }

        isSending=true;
        sendBtn.disabled=true;
        var typingEl=showTyping();

        fetch(CHAT_PROXY_URL,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                message:text,
                history:chatHistory.slice(-8),
                pageContext:liveDealsContext
            })
        })
        .then(function(res){
            return res.json().then(function(data){return {ok:res.ok,data:data}});
        })
        .then(function(result){
            typingEl.remove();
            if(result.ok&&result.data&&result.data.reply){
                var reply=result.data.reply;
                chatHistory.push({role:"user",text:text});
                chatHistory.push({role:"model",text:reply});
                appendMessage("bot",reply);
            }else{
                appendMessage("bot",(result.data&&result.data.error)||"Sorry, Dealora AI could not reply right now. Please try again.");
            }
        })
        .catch(function(){
            typingEl.remove();
            appendMessage("bot","Could not reach the Dealora AI proxy right now. Please try again or visit https://github.com/gheeraavishakaa-cpu/Dealora/issues");
        })
        .finally(function(){
            isSending=false;
            sendBtn.disabled=false;
        });
    }

    form.addEventListener("submit",function(e){
        e.preventDefault();
        sendMessage(input.value);
    });
    if(chips){
        chips.querySelectorAll(".cchip").forEach(function(btn){
            btn.addEventListener("click",function(){
                sendMessage(btn.dataset.q||btn.textContent);
            });
        });
    }
})();
})();
