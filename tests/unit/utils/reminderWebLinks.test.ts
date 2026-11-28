import { reminderWebLinks, renderReminderWebLinks } from '../../../src/utils/reminderWebLinks';

describe('reminder web links', () => {
  it('finds multiple addresses within title or note and preserves text ranges', () => {
    const text = 'I need to go to www.x.com, then example.org/path?q=yes#now.';
    const links = reminderWebLinks(text);
    expect(links.map(link => link.url)).toEqual(['https://www.x.com', 'https://example.org/path?q=yes#now']);
    expect(links.map(link => text.slice(link.start, link.end))).toEqual(['www.x.com', 'example.org/path?q=yes#now']);
  });

  it('supports escaped dots and full URLs with balanced parentheses', () => {
    expect(reminderWebLinks('Visit www\\.x.com or (https://example.com/a_(b)).').map(link => link.url)).toEqual(['https://www.x.com', 'https://example.com/a_(b)']);
  });

  it('ignores email, non-web schemes, credentials and invalid addresses', () => {
    expect(reminderWebLinks('user@mail.example.com javascript:alert(1) file:///tmp/test ftp://example.com https://')).toEqual([]);
    expect(reminderWebLinks('https://user:pass@example.com')).toEqual([]);
  });

  it('preserves explicit HTTP, ports and multiple links', () => {
    expect(reminderWebLinks('http://localhost:8000/path and EXAMPLE.COM:8443/a!').map(link => link.url)).toEqual(['http://localhost:8000/path', 'https://EXAMPLE.COM:8443/a']);
  });

  it('renders only addresses as links, keeps surrounding text literal and routes activation once', () => {
    const el = document.createElement('p');
    const open = jest.fn();
    const text = 'I need to go to www.x.com. <b>Keep text</b> https://example.org';
    renderReminderWebLinks(el, text, open);
    expect(el.textContent).toBe(text);
    expect(el.querySelector('b')).toBeNull();
    const links = el.querySelectorAll('a');
    expect(links).toHaveLength(2);
    links[0].click();
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://www.x.com');
  });
});
