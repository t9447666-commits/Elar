<script>
function onElementInserted(containerSelector, elementSelector, callback) {
    const onMutationsObserved = (mutations => {
        mutations.forEach(mutation => {
            if (mutation.addedNodes.length) {
                const elements = $(mutation.addedNodes).find(elementSelector);
                for (let i = 0, len = elements.length; i < len; i++) {
                    callback(elements[i]);
                }
            }
        });
    });

    const waitForElement = $(containerSelector)[0];
    const MutationObserver = window.MutationObserver || window.WebKitMutationObserver;
    const observer = new MutationObserver(onMutationsObserved);    
    observer.observe(waitForElement, { childList: true, subtree: true });
}

onElementInserted('body', '.form_result.success', element => {
    ym(101292959, 'reachGoal', 'zayavka');
});

onElementInserted('body', '#one_click_buy_result', element => {
    const waitForClass = document.querySelector('#one_click_buy_result');
    let prevState = waitForClass.classList.contains('alert-success');
    const observer2 = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            const { target } = mutation;
            if (mutation.attributeName === 'class') {
                const currentState = mutation.target.classList.contains('alert-success');
                if (prevState !== currentState) {
                    prevState = currentState;
                    ym(101292959, 'reachGoal', 'zayavka');
                }
            }
        });
    });
    observer2.observe(waitForClass, { attributes: true });
});
</script>