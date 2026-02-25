
import sys

def check_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            brackets = []
            matching = {')': '(', '}': '{', ']': '['}
            for i, char in enumerate(content):
                if char in '({[':
                    brackets.append((char, i))
                elif char in ')}]':
                    if not brackets:
                        print(f"Extra closing bracket {char} at index {i}")
                        # Show context
                        start = max(0, i - 50)
                        end = min(len(content), i + 50)
                        print(f"Context: {content[start:end]}")
                        return
                    top_char, top_idx = brackets.pop()
                    if top_char != matching[char]:
                        print(f"Mismatched bracket {char} at index {i}, matches {top_char} at index {top_idx}")
                        # Show context
                        start = max(0, i - 50)
                        end = min(len(content), i + 50)
                        print(f"Context: {content[start:end]}")
                        return
            if brackets:
                for char, i in brackets:
                    print(f"Unclosed bracket {char} at index {i}")
                    # Show context
                    start = max(0, i - 50)
                    end = min(len(content), i + 50)
                    print(f"Context: {content[start:end]}")
                return
            print("Brackets are balanced!")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_file(r'i:\google folder\school_management_system\js\modules\teachers.js')
