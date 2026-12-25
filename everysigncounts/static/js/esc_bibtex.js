(function () {
  var button = document.getElementById('bibtex_copy');
  var code = document.getElementById('bibtex_code');

  button.onclick = function () {
    navigator.clipboard.writeText(code.textContent).then(function () {
      button.textContent = 'Copied';
      setTimeout(function () { button.textContent = 'Copy'; }, 1500);
    });
  };
})();
