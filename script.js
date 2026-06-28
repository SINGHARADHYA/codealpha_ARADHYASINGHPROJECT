document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const displayHistory = document.getElementById('display-history');
  const displayCurrent = document.getElementById('display-current');
  const buttons = document.querySelectorAll('.btn');

  // Calculator State
  let currentInput = '0';      // The number currently being entered
  let expressionHistory = '';  // The expression history string (e.g., "12 + 5 -")
  let isResultDisplayed = false; // Flag to reset display on new numbers after equals

  // Operator map for clean displays
  const operatorSymbols = {
    'add': '+',
    'subtract': '-',
    'multiply': '×',
    'divide': '÷'
  };

  const reverseOperatorSymbols = {
    '+': 'add',
    '-': 'subtract',
    '*': 'multiply',
    '×': 'multiply',
    '/': 'divide',
    '÷': 'divide'
  };

  // Main Event Handler for Buttons
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const value = button.getAttribute('data-value');
      handleInput(value);
    });
  });

  // Keyboard Event Listener
  window.addEventListener('keydown', (e) => {
    let key = e.key;

    // Prevent default browser scrolling/behaviors for spaces/keys if needed
    if (key === ' ' || key === 'Enter') {
      e.preventDefault();
    }

    let mappedValue = null;

    if (/[0-9]/.test(key)) {
      mappedValue = key;
    } else if (key === '.') {
      mappedValue = 'decimal';
    } else if (key === '+' || key === '-' || key === '*' || key === '/') {
      mappedValue = reverseOperatorSymbols[key];
    } else if (key === 'Enter' || key === '=') {
      mappedValue = 'equals';
    } else if (key === 'Backspace') {
      mappedValue = 'backspace';
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
      mappedValue = 'clear';
    } else if (key === '%') {
      mappedValue = 'percent';
    }

    if (mappedValue) {
      handleInput(mappedValue);
      triggerButtonFeedback(mappedValue);
    }
  });

  // Action Processor
  function handleInput(value) {
    if (value === 'clear') {
      clearCalculator();
    } else if (value === 'backspace') {
      handleBackspace();
    } else if (value === 'percent') {
      handlePercent();
    } else if (value === 'decimal') {
      handleDecimal();
    } else if (value === 'equals') {
      evaluateExpression();
    } else if (Object.keys(operatorSymbols).includes(value)) {
      handleOperator(value);
    } else {
      // It's a digit 0-9
      handleDigit(value);
    }
    updateDisplay();
  }

  // Handle number input (0-9)
  function handleDigit(digit) {
    if (isResultDisplayed) {
      currentInput = digit;
      expressionHistory = '';
      isResultDisplayed = false;
    } else {
      if (currentInput === '0') {
        currentInput = digit;
      } else {
        currentInput += digit;
      }
    }
  }

  // Handle decimal points (.)
  function handleDecimal() {
    if (isResultDisplayed) {
      currentInput = '0.';
      expressionHistory = '';
      isResultDisplayed = false;
      return;
    }

    if (currentInput === '') {
      currentInput = '0.';
    } else if (!currentInput.includes('.')) {
      currentInput += '.';
    }
  }

  // Handle backspace (⌫)
  function handleBackspace() {
    if (isResultDisplayed) {
      clearCalculator();
      return;
    }

    if (currentInput.length > 0 && currentInput !== '0') {
      currentInput = currentInput.slice(0, -1);
      if (currentInput === '' || currentInput === '-') {
        currentInput = '0';
      }
    }
  }

  // Handle Percent (%)
  function handlePercent() {
    if (currentInput && currentInput !== 'Error') {
      const num = parseFloat(currentInput);
      if (!isNaN(num)) {
        // Prevent floating issues (e.g. 0.07 / 100)
        currentInput = parseFloat((num / 100).toFixed(12)).toString();
        isResultDisplayed = false;
      }
    }
  }

  // Handle operators (+, -, ×, ÷)
  function handleOperator(operatorKey) {
    const operatorSymbol = operatorSymbols[operatorKey];

    // If "Error" is displayed, reset it
    if (currentInput === 'Error') {
      clearCalculator();
      return;
    }

    if (isResultDisplayed) {
      // Continue from the previous result
      expressionHistory = `${currentInput} ${operatorSymbol} `;
      currentInput = '';
      isResultDisplayed = false;
      return;
    }

    if (currentInput !== '') {
      // If we have current input, append it and the operator to history
      expressionHistory += `${currentInput} ${operatorSymbol} `;
      currentInput = '';
    } else if (expressionHistory !== '') {
      // If no current input, but history exists, change the trailing operator
      const trimmed = expressionHistory.trim();
      const lastChar = trimmed.charAt(trimmed.length - 1);
      
      if (['+', '-', '×', '÷'].includes(lastChar)) {
        expressionHistory = trimmed.slice(0, -1) + `${operatorSymbol} `;
      }
    } else {
      // If everything is empty, assume starting with 0
      expressionHistory = `0 ${operatorSymbol} `;
    }
  }

  // Evaluate Expression (=)
  function evaluateExpression() {
    if (isResultDisplayed || expressionHistory === '') {
      return;
    }

    let fullExpression = expressionHistory + currentInput;
    
    // Clean up trailing operator in case user presses '=' with empty current input
    if (currentInput === '') {
      fullExpression = expressionHistory.trim();
      const lastChar = fullExpression.charAt(fullExpression.length - 1);
      if (['+', '-', '×', '÷'].includes(lastChar)) {
        fullExpression = fullExpression.slice(0, -1).trim();
      }
    }

    const result = calculate(fullExpression);

    if (result === 'Error') {
      displayHistory.textContent = fullExpression + ' =';
      currentInput = 'Error';
      expressionHistory = '';
    } else {
      displayHistory.textContent = fullExpression + ' =';
      currentInput = result;
      expressionHistory = '';
    }
    
    isResultDisplayed = true;
  }

  // Pure Math Calculation Logic
  function calculate(expr) {
    // Replace visual symbols with standard JS operators
    let sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/');

    // Strict validation check for valid characters to prevent arbitrary script execution
    sanitized = sanitized.trim();
    if (!/^[0-9\+\-\*\/\.\s]+$/.test(sanitized)) {
      return 'Error';
    }

    try {
      // Safe math parsing
      const evalFn = new Function(`return (${sanitized})`);
      const val = evalFn();

      if (val === Infinity || val === -Infinity || isNaN(val)) {
        return 'Error';
      }

      // Format result to prevent floating point inaccuracies and overflow
      if (Number.isInteger(val)) {
        return val.toString();
      } else {
        // Limit to 10 decimal places and trim trailing zeros
        return parseFloat(val.toFixed(10)).toString();
      }
    } catch (e) {
      return 'Error';
    }
  }

  // Reset the calculator
  function clearCalculator() {
    currentInput = '0';
    expressionHistory = '';
    isResultDisplayed = false;
    displayHistory.textContent = '';
    displayCurrent.textContent = '0';
  }

  // Update DOM Display Elements
  function updateDisplay() {
    // Handle display overflow scrolling smoothly
    displayHistory.textContent = expressionHistory;
    displayCurrent.textContent = currentInput || '0';
    
    // Scroll to the rightmost part if expression overflows
    displayHistory.scrollLeft = displayHistory.scrollWidth;
    displayCurrent.scrollLeft = displayCurrent.scrollWidth;
  }

  // Visual feedback animation for keyboard keypresses
  function triggerButtonFeedback(value) {
    let button = null;
    if (/[0-9]/.test(value)) {
      button = Array.from(buttons).find(btn => btn.getAttribute('data-value') === value && btn.classList.contains('btn-num'));
    } else {
      button = Array.from(buttons).find(btn => btn.getAttribute('data-value') === value);
    }

    if (button) {
      button.classList.add('key-pressed');
      setTimeout(() => {
        button.classList.remove('key-pressed');
      }, 100);
    }
  }
});
