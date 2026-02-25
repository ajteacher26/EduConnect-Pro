
import sys

def check_brackets_smart(filename):
    with open(filename, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    
    stack = []
    pairs = {'{': '}', '[': ']', '(': ')'}
    in_string = None
    in_comment = None
    escaped = False
    
    i = 0
    while i < len(content):
        char = content[i]
        
        if escaped:
            escaped = False
            i += 1
            continue
            
        if char == '\\':
            escaped = True
            i += 1
            continue
            
        if in_comment == 'single':
            if char == '\n':
                in_comment = None
            i += 1
            continue
            
        if in_comment == 'multi':
            if char == '*' and i+1 < len(content) and content[i+1] == '/':
                in_comment = None
                i += 2
                continue
            i += 1
            continue
            
        if in_string:
            if char == in_string:
                in_string = None
            i += 1
            continue
            
        # Check for starting comment/string
        if char == '/' and i+1 < len(content):
            if content[i+1] == '/':
                in_comment = 'single'
                i += 2
                continue
            if content[i+1] == '*':
                in_comment = 'multi'
                i += 2
                continue
                
        if char in ("'", '"', '`'):
            in_string = char
            i += 1
            continue
            
        if char in '{[(':
            stack.append((char, i))
        elif char in '}])':
            if not stack:
                # Find line/col
                lines = content[:i].split('\n')
                print(f"Extra closing bracket '{char}' at Line {len(lines)}, Col {len(lines[-1])+1}")
                return
            top, pos = stack.pop()
            if pairs[top] != char:
                lines = content[:i].split('\n')
                print(f"Mismatched bracket at Line {len(lines)}, Col {len(lines[-1])+1}: expected {pairs[top]}, found {char}")
                return
        
        i += 1
        
    if stack:
        char, pos = stack[-1]
        lines = content[:pos].split('\n')
        print(f"Unclosed bracket '{char}' at Line {len(lines)}, Col {len(lines[-1])+1}")
    else:
        print("Balance perfect")

if __name__ == "__main__":
    check_brackets_smart(sys.argv[1])
