window.addEventListener("load", () => {
    const scrollBtn = document.createElement("button");
    scrollBtn.innerText = "Back to Top";
    scrollBtn.style.position = "fixed";
    scrollBtn.style.bottom = "20px";
    scrollBtn.style.right = "20px";
    scrollBtn.style.padding = "12px";
    scrollBtn.style.display = "none";
    scrollBtn.style.zIndex = "1000";
    scrollBtn.style.cursor = "pointer";
    document.body.appendChild(scrollBtn);

    scrollBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("scroll", () => {
        scrollBtn.style.display = window.scrollY > 200 ? "block" : "none";
    });
});